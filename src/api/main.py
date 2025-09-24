import os
import pickle
import json
import uvicorn
import hashlib
import numpy as np
import pandas as pd
from typing import List, Dict, Union
from pydantic import BaseModel, Field, validator
from fastapi import FastAPI, HTTPException, status
from pathlib import Path
from sklearn.pipeline import Pipeline
from fastapi.middleware.cors import CORSMiddleware

# --- Configuration & Model Loading ---
BASE_DIR = Path(__file__).resolve().parents[2]
MODEL_DIR = BASE_DIR / "models"
MODEL_FILE = MODEL_DIR / "housing_model_v1.pkl"
METADATA_FILE = MODEL_DIR / "housing_model_v1_meta.json"

# Check if model files exist
if not (MODEL_DIR / MODEL_FILE).exists() or not (MODEL_DIR / METADATA_FILE).exists():
    raise FileNotFoundError(
        "Model files not found. Please ensure 'housing_model_v1.pkl' "
        "and 'housing_model_v1_meta.json' are in the 'models/' directory."
    )

# Load the model and metadata
with open(MODEL_DIR / MODEL_FILE, 'rb') as f:
    model_pipeline = pickle.load(f)

with open(MODEL_DIR / METADATA_FILE, 'r') as f:
    model_metadata = json.load(f)

# Initialize the FastAPI application
app = FastAPI(
    title="Housing Price Prediction API",
    description="A simple API for predicting housing prices.",
    version=model_metadata.get("model_version", "unknown")
)

# Add CORS middleware
# This is crucial for allowing requests from your frontend application
# During development, it's common to allow all origins
# In production, you should restrict this to your frontend's domain
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Pydantic Models for API Request & Response ---
# Pydantic handles automatic data validation and documentation for the API.
class PredictRequest(BaseModel):
    """
    Schema for the prediction request body.
    
    NOTE: The 'price_per_sqft_clipped' feature is included here because the
    model was trained with it. However, this is a form of data leakage as
    this feature is derived from the target variable. For a production-ready
    system, you should retrain the model without this feature and remove it
    from the API input.
    """
    area_sqft: float = Field(..., ge=100.0, le=20000.0, description="Area in square feet.")
    bedrooms: int = Field(..., ge=0, description="Number of bedrooms.")
    bathrooms: int = Field(..., ge=0, description="Number of bathrooms.")
    price_per_sqft_clipped: float = Field(..., ge=0.0, description="Price per square foot, clipped.")
    property_type: str = Field(..., description="Type of property.")
    furnishing_status: str = Field(..., description="Furnishing status of the property.")
    
    # Custom validator for categorical fields
    @validator('property_type')
    def validate_property_type(cls, v):
        allowed_types = model_metadata.get("preprocessing", {}).get("category_mappings", {}).get("property_type", [])
        if v not in allowed_types:
            raise ValueError(f"Property type must be one of: {', '.join(allowed_types)}")
        return v

    @validator('furnishing_status')
    def validate_furnishing_status(cls, v):
        allowed_statuses = model_metadata.get("preprocessing", {}).get("category_mappings", {}).get("furnishing_status", [])
        if v not in allowed_statuses:
            raise ValueError(f"Furnishing status must be one of: {', '.join(allowed_statuses)}")
        return v

class PredictResponse(BaseModel):
    """
    Schema for the prediction response body.
    """
    predicted_price: float = Field(..., description="Predicted price in lakhs.")
    model_version: str = Field(..., description="Version of the model used for prediction.")
    input_checksum: str = Field(..., description="SHA-256 checksum of the input data.")
    explanations: Dict[str, Union[List[str], List[float]]]

# --- API Endpoints ---
@app.post("/predict", response_model=PredictResponse, status_code=status.HTTP_200_OK)
async def predict_price(request: PredictRequest):
    """
    Predicts the price of a housing property based on input features.
    
    Performs data validation and uses the pre-trained model pipeline
    to make a single prediction.
    """
    try:
        # Check if the model is a pipeline and has the required steps
        if not isinstance(model_pipeline, Pipeline) or 'preprocessor' not in model_pipeline.named_steps or 'regressor' not in model_pipeline.named_steps:
            raise ValueError("Invalid model pipeline. Expected a scikit-learn Pipeline with 'preprocessor' and 'regressor' steps.")

        # Create a DataFrame from the request for the pipeline
        input_data = pd.DataFrame([request.model_dump()])
        
        # Ensure the feature order matches the training data
        feature_order = model_metadata.get("feature_order", [])
        input_data = input_data[feature_order]

        # Use the pipeline to predict the price
        prediction = model_pipeline.predict(input_data)[0]

        # Calculate a simple checksum for data integrity
        input_checksum = hashlib.sha256(json.dumps(request.model_dump(), sort_keys=True).encode()).hexdigest()

        # Generate simple feature importance explanations
        # Note: This is a simplified example. For a real app, you would
        # save and use the actual coefficients.
        coefficients = model_pipeline.named_steps['regressor'].coef_
        feature_names = model_pipeline.named_steps['preprocessor'].get_feature_names_out(feature_order)
        
        # Get feature names from the preprocessor's output, which is a list.
        # This aligns the coefficients to the correct feature names.
        important_features = [name for name, coef in zip(feature_names, coefficients) if abs(coef) > 50]

        # Construct the response
        response = {
            "predicted_price": round(prediction, 2),
            "model_version": model_metadata.get("model_version", "unknown"),
            "input_checksum": input_checksum,
            "explanations": {
                "important_features": important_features,
                "prediction_interval": [
                    round(prediction * 0.9, 2), 
                    round(prediction * 1.1, 2)
                ] # Simplified interval for demonstration
            }
        }
        
        return response
    
    except Exception as e:
        # Catch any unexpected errors and return a 500 status
        raise HTTPException(status_code=500, detail=str(e))

# --- Main Entry Point for Uvicorn ---
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
