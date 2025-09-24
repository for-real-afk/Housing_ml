Housing Price Prediction API
This project provides a simple RESTful API for predicting housing prices based on various features using a pre-trained machine learning model. The API is built with FastAPI, a modern, high-performance web framework for building APIs with Python.

Prerequisites
Before running the API, you'll need to set up a Python environment and install the required dependencies.

Python 3.8+

pip (Python package installer)

Setup and Installation
Clone the Repository:

git clone <your-repository-url>
cd <your-repository-name>

Create a Virtual Environment:
It's highly recommended to use a virtual environment to manage project dependencies.

python -m venv venv

Activate the Virtual Environment:

On macOS and Linux:

source venv/bin/activate

On Windows:

.\venv\Scripts\activate

Install Dependencies:
Install all the required packages using the requirements.txt file.

pip install -r requirements.txt

Running the API
To start the API server, run the following command from the root of the project directory.

uvicorn src.api.main:app --reload

The --reload flag enables auto-reloading, so the server will automatically restart whenever you make code changes.

The API will be available at http://127.0.0.1:8000. You can view the interactive documentation at http://127.0.0.1:8000/docs.

API Endpoints
POST /predict
Predicts the price of a house.

Request Body:
The request body must be a JSON object containing the following features:

Parameter

Type

Description

area_sqft

float

Area in square feet.

bedrooms

int

Number of bedrooms.

bathrooms

int

Number of bathrooms.

price_per_sqft_clipped

float

Price per square foot (for demonstration).

property_type

str

Type of property.

furnishing_status

str

Furnishing status.

Example Request:

{
  "area_sqft": 1500.0,
  "bedrooms": 3,
  "bathrooms": 2,
  "price_per_sqft_clipped": 500.0,
  "property_type": "Apartment",
  "furnishing_status": "Furnished"
}
