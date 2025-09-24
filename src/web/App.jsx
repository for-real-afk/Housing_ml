import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from 'recharts';

// Pydantic-like validation in the frontend for cleaner UX
const validate = (formData, metadata) => {
  const errors = {};
  
  if (!formData.area_sqft || formData.area_sqft < 100 || formData.area_sqft > 20000) {
    errors.area_sqft = 'Area must be between 100 and 20000 sqft.';
  }
  if (!formData.bedrooms || formData.bedrooms < 0) {
    errors.bedrooms = 'Bedrooms must be a non-negative number.';
  }
  if (!formData.bathrooms || formData.bathrooms < 0) {
    errors.bathrooms = 'Bathrooms must be a non-negative number.';
  }
  if (!formData.price_per_sqft_clipped || formData.price_per_sqft_clipped < 0) {
      errors.price_per_sqft_clipped = 'Price per sqft must be a non-negative number.';
  }
  if (!formData.property_type || !metadata.preprocessing.category_mappings.property_type.includes(formData.property_type)) {
    errors.property_type = 'Invalid property type.';
  }
  if (!formData.furnishing_status || !metadata.preprocessing.category_mappings.furnishing_status.includes(formData.furnishing_status)) {
    errors.furnishing_status = 'Invalid furnishing status.';
  }
  
  return errors;
};

// Dummy metadata to populate dropdowns and mimic API behavior
const dummyMetadata = {
  "model_version": "v1.0",
  "created_at": "2025-09-23T15:26:00Z",
  "preprocessing": {
    "category_mappings": {
      "property_type": ["Apartment", "Builder Floor", "Studio"],
      "furnishing_status": ["Fully Furnished", "Semi", "Unfurnished"]
    }
  }
};

const App = () => {
  const [formData, setFormData] = useState({
    area_sqft: '',
    bedrooms: '',
    bathrooms: '',
    price_per_sqft_clipped: '',
    property_type: 'Apartment',
    furnishing_status: 'Fully Furnished',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [apiMetadata, setApiMetadata] = useState(dummyMetadata); // Use dummy data initially

  const apiBaseUrl = 'http://127.0.0.1:8000';

  // In a real application, you would fetch this from your /metadata endpoint
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const response = await axios.get(`${apiBaseUrl}/metadata`);
        setApiMetadata(response.data);
      } catch (error) {
        console.error('Failed to fetch metadata:', error);
      }
    };
    // fetchMetadata();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate(formData, apiMetadata);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsLoading(true);
    setPrediction(null);

    try {
      const payload = {
        ...formData,
        area_sqft: parseFloat(formData.area_sqft),
        bedrooms: parseInt(formData.bedrooms, 10),
        bathrooms: parseInt(formData.bathrooms, 10),
        price_per_sqft_clipped: parseFloat(formData.price_per_sqft_clipped),
      };

      const response = await axios.post(`${apiBaseUrl}/predict`, payload);
      setPrediction(response.data);
    } catch (err) {
      setErrors({ api: 'Prediction failed. Please check your API server.' });
      console.error('API Error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Sample data for the chart, a real app would get this from API metadata
  const chartData = [
    { name: 'Predicted', price: prediction?.predicted_price || 0 },
    { name: 'Dataset Median', price: 150 },
    { name: 'Dataset 75th %', price: 220 },
  ];

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl bg-white dark:bg-gray-800 rounded-2xl shadow-xl flex flex-col lg:flex-row overflow-hidden">
        
        {/* Prediction Form Section */}
        <div className="w-full lg:w-1/2 p-6 sm:p-10 flex flex-col justify-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-center text-gray-900 dark:text-white mb-6">
            Predict House Price 🏠
          </h1>
          <p className="text-center text-gray-500 dark:text-gray-400 mb-8">
            Enter property details to get an instant price estimation.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Area Input */}
            <div>
              <label htmlFor="area_sqft" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Area (sqft)
              </label>
              <input
                type="number"
                name="area_sqft"
                id="area_sqft"
                value={formData.area_sqft}
                onChange={handleChange}
                min="100"
                max="20000"
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
              {errors.area_sqft && <p className="mt-2 text-sm text-red-600">{errors.area_sqft}</p>}
            </div>

            {/* Bedrooms & Bathrooms */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="bedrooms" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Bedrooms
                </label>
                <input
                  type="number"
                  name="bedrooms"
                  id="bedrooms"
                  value={formData.bedrooms}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                {errors.bedrooms && <p className="mt-2 text-sm text-red-600">{errors.bedrooms}</p>}
              </div>
              <div>
                <label htmlFor="bathrooms" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Bathrooms
                </label>
                <input
                  type="number"
                  name="bathrooms"
                  id="bathrooms"
                  value={formData.bathrooms}
                  onChange={handleChange}
                  min="0"
                  className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                />
                {errors.bathrooms && <p className="mt-2 text-sm text-red-600">{errors.bathrooms}</p>}
              </div>
            </div>

            {/* Price Per Sqft Input - IMPORTANT: This feature is for demonstration due to data leakage. */}
            <div>
              <label htmlFor="price_per_sqft_clipped" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Price per Sqft (lakhs)
              </label>
              <input
                type="number"
                name="price_per_sqft_clipped"
                id="price_per_sqft_clipped"
                value={formData.price_per_sqft_clipped}
                onChange={handleChange}
                min="0"
                className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              />
              {errors.price_per_sqft_clipped && <p className="mt-2 text-sm text-red-600">{errors.price_per_sqft_clipped}</p>}
            </div>

            {/* Property & Furnishing Status Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="property_type" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Property Type
                </label>
                <select
                  name="property_type"
                  id="property_type"
                  value={formData.property_type}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                  {apiMetadata.preprocessing.category_mappings.property_type.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                {errors.property_type && <p className="mt-2 text-sm text-red-600">{errors.property_type}</p>}
              </div>
              <div>
                <label htmlFor="furnishing_status" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Furnishing Status
                </label>
                <select
                  name="furnishing_status"
                  id="furnishing_status"
                  value={formData.furnishing_status}
                  onChange={handleChange}
                  className="mt-1 block w-full rounded-md border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                >
                  {apiMetadata.preprocessing.category_mappings.furnishing_status.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
                {errors.furnishing_status && <p className="mt-2 text-sm text-red-600">{errors.furnishing_status}</p>}
              </div>
            </div>

            {errors.api && <p className="text-center text-red-600 mt-4">{errors.api}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400"
            >
              {isLoading ? 'Estimating price...' : 'Predict Price'}
            </button>
          </form>
        </div>

        {/* Prediction Result Section */}
        <div className="w-full lg:w-1/2 bg-indigo-50 dark:bg-gray-700 p-6 sm:p-10 flex flex-col justify-center text-center">
          {prediction ? (
            <div className="space-y-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                Predicted Price
              </h2>
              <p className="text-5xl sm:text-6xl font-extrabold text-indigo-600 dark:text-indigo-400">
                ₹{prediction.predicted_price.toFixed(2)}
                <span className="text-xl sm:text-2xl font-normal ml-2">lakhs</span>
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Model Version: v{prediction.model_version}
              </p>
              
              <div className="text-left">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
                  Key Influences
                </h3>
                <ul className="text-gray-600 dark:text-gray-400 list-disc list-inside">
                  {prediction.explanations?.important_features.map(feature => (
                    <li key={feature}>{feature} was a strong predictor.</li>
                  ))}
                </ul>
              </div>

              <div className="mt-8">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
                  Prediction vs. Dataset
                </h3>
                <div style={{ width: '100%', height: 200 }}>
                  <ResponsiveContainer>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" stroke="#6b7280" />
                      <YAxis stroke="#6b7280" />
                      <Tooltip />
                      <Bar dataKey="price" fill="#6366f1" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              
            </div>
          ) : (
            <div className="text-gray-500 dark:text-gray-400">
              <span className="text-6xl mb-4">🔮</span>
              <p className="mt-4 text-xl">Enter details to see the magic!</p>
            </div>
          )}
        </div>
        
      </div>
    </div>
  );
};

export default App;
