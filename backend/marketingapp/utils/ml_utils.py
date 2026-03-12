import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import StandardScaler
import joblib
import io
import json
import base64
from datetime import datetime
import os
from .mongo import get_budget_data_collection, get_ml_models_collection

# Channel configurations
CHANNEL_CONFIG = {
    'paid_search': {
        'features': ['spend', 'clicks', 'conversions', 'ctr', 'cpc'],
        'target': 'roi',
        'description': 'Paid Search Budget Optimization'
    },
    'social_media': {
        'features': ['spend', 'impressions', 'engagements', 'followers_gained', 'cpc', 'engagement_rate', 'conversion_rate'],
        'target': 'roi',
        'description': 'Social Media Budget Optimization'
    },
    'email_marketing': {
        'features': ['spend', 'subscriber_count', 'emails_sent', 'open_rate', 'click_rate', 'conversion_rate', 'unsubscribe_rate'],
        'target': 'roi',
        'description': 'Email Marketing Budget Optimization'
    },
    'display_ads': {
        'features': ['spend', 'impressions', 'clicks', 'conversions', 'ctr', 'cpc', 'viewability_rate'],
        'target': 'roi',
        'description': 'Display Ads Budget Optimization'
    },
    'content_seo': {
        'features': ['spend', 'content_pieces', 'organic_traffic', 'keyword_rankings', 'backlinks_gained', 'organic_conversions', 'time_on_page'],
        'target': 'roi',
        'description': 'Content & SEO Budget Optimization'
    }
}

def prepare_budget_data(data):
    """Prepare and clean budget allocation data for ML"""
    df = pd.DataFrame(data)

    # Convert date columns
    if 'date' in df.columns:
        df['date'] = pd.to_datetime(df['date'])
        df['month'] = df['date'].dt.month
        df['year'] = df['date'].dt.year

    # Handle missing values
    df = df.fillna(0)

    return df

def train_budget_allocation_model(user_id, historical_data):
    """Train ML model for budget allocation optimization"""
    try:
        df = prepare_budget_data(historical_data)

        # Features for prediction
        feature_cols = ['month', 'year', 'previous_spend', 'previous_roi', 'channel_performance']
        target_cols = ['optimal_paid_search', 'optimal_social_media', 'optimal_email',
                      'optimal_display', 'optimal_content_seo']

        # Check if we have enough data
        if len(df) < 10:
            return {'error': 'Insufficient data for training. Need at least 10 data points.'}

        X = df[feature_cols]
        y = df[target_cols]

        # Split data
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        # Scale features
        scaler = StandardScaler()
        X_train_scaled = scaler.fit_transform(X_train)
        X_test_scaled = scaler.transform(X_test)

        # Train model
        model = RandomForestRegressor(n_estimators=100, random_state=42)
        model.fit(X_train_scaled, y_train)

        # Evaluate model
        y_pred = model.predict(X_test_scaled)
        mae = mean_absolute_error(y_test, y_pred)
        mse = mean_squared_error(y_test, y_pred)
        r2 = r2_score(y_test, y_pred)

        # Save model to database
        model_buffer = io.BytesIO()
        joblib.dump({'model': model, 'scaler': scaler, 'feature_cols': feature_cols}, model_buffer)
        model_binary = model_buffer.getvalue()

        ml_models_collection = get_ml_models_collection()

        # Deactivate previous models
        ml_models_collection.update_many(
            {'user_id': user_id, 'model_type': 'budget_allocation'},
            {'$set': {'is_active': False}}
        )

        model_doc = {
            'user_id': user_id,
            'model_type': 'budget_allocation',
            'model_data': model_binary,
            'metrics': {
                'mae': mae,
                'mse': mse,
                'r2_score': r2
            },
            'is_active': True,
            'created_at': datetime.utcnow()
        }

        result = ml_models_collection.insert_one(model_doc)

        return {
            'model_id': str(result.inserted_id),
            'metrics': {
                'mae': mae,
                'mse': mse,
                'r2_score': r2
            },
            'data_points': len(df)
        }

    except Exception as e:
        return {'error': str(e)}

def predict_budget_allocation(user_id, input_data):
    """Make predictions using trained model"""
    try:
        ml_models_collection = get_ml_models_collection()

        model_doc = ml_models_collection.find_one(
            {'user_id': user_id, 'model_type': 'budget_allocation', 'is_active': True},
            sort=[('created_at', -1)]
        )

        if not model_doc:
            return {'error': 'No trained model found for user'}

        # Load model
        model_data = joblib.load(io.BytesIO(model_doc['model_data']))
        model = model_data['model']
        scaler = model_data['scaler']
        feature_cols = model_data['feature_cols']

        # Prepare input
        input_df = pd.DataFrame([input_data])
        input_df = prepare_budget_data([input_data])  # Ensure proper preprocessing

        if len(input_df) == 0:
            return {'error': 'Invalid input data'}

        X_input = input_df[feature_cols]
        X_input_scaled = scaler.transform(X_input)

        # Make prediction
        prediction = model.predict(X_input_scaled)[0]

        # Convert to percentages
        total = sum(prediction)
        if total > 0:
            allocation_percentages = (prediction / total * 100).round(1)
        else:
            allocation_percentages = [20.0] * 5  # Default equal allocation

        channels = ['paid_search', 'social_media', 'email', 'display', 'content_seo']

        return {
            'allocations': dict(zip(channels, allocation_percentages)),
            'predicted_values': dict(zip(channels, prediction.round(2))),
            'model_id': str(model_obj.id)
        }

    except Exception as e:
        return {'error': str(e)}
        input_df['month'] = pd.to_datetime(input_df['date']).dt.month
        input_df['year'] = pd.to_datetime(input_df['date']).dt.year

        X_input = input_df[feature_cols]
        X_input_scaled = scaler.transform(X_input)

        # Make prediction
        prediction = model.predict(X_input_scaled)[0]

        # Convert to percentages
        total = sum(prediction)
        if total > 0:
            allocation_percentages = (prediction / total * 100).round(1)
        else:
            allocation_percentages = [20.0] * 5  # Default equal allocation

        channels = ['paid_search', 'social_media', 'email', 'display', 'content_seo']

        return {
            'allocations': dict(zip(channels, allocation_percentages)),
            'predicted_values': dict(zip(channels, prediction.round(2))),
            'model_id': str(model_doc['_id'])
        }

    except Exception as e:
        return {'error': str(e)}

def analyze_channel_performance(historical_data):
    """Analyze historical performance by channel"""
    try:
        df = pd.DataFrame(historical_data)

        # Group by channel and calculate metrics
        channel_analysis = {}

        for channel in df['channel'].unique():
            channel_data = df[df['channel'] == channel]

            total_spend = channel_data.get('spend', channel_data.get('total_spend', 0)).sum()
            total_revenue = channel_data.get('revenue', channel_data.get('total_revenue', 0)).sum()
            total_impressions = channel_data.get('impressions', 0).sum()
            total_clicks = channel_data.get('clicks', 0).sum()
            total_conversions = channel_data.get('conversions', 0).sum()

            # Calculate ROI
            roi = ((total_revenue - total_spend) / total_spend * 100) if total_spend > 0 else 0

            # Calculate other metrics
            ctr = (total_clicks / total_impressions * 100) if total_impressions > 0 else 0
            cpc = (total_spend / total_clicks) if total_clicks > 0 else 0
            cpa = (total_spend / total_conversions) if total_conversions > 0 else 0

            channel_analysis[channel] = {
                'total_spend': round(total_spend, 2),
                'total_revenue': round(total_revenue, 2),
                'roi': round(roi, 2),
                'total_impressions': int(total_impressions),
                'total_clicks': int(total_clicks),
                'total_conversions': int(total_conversions),
                'ctr': round(ctr, 2),
                'cpc': round(cpc, 2),
                'cpa': round(cpa, 2),
                'data_points': len(channel_data)
            }

        return channel_analysis

    except Exception as e:
        return {'error': str(e)}

def generate_budget_recommendations(user_id, total_budget, current_data):
    """Generate AI-powered budget recommendations"""
    try:
        # Get historical data from MongoDB
        budget_collection = get_budget_data_collection()
        historical = list(budget_collection.find({'user_id': user_id}).sort('date', -1).limit(50))

        if len(historical) < 5:
            # Fallback to rule-based recommendations
            return generate_rule_based_recommendations(total_budget, current_data)

        # Convert to DataFrame for ML processing
        data = []
        for record in historical:
            data.append({
                'date': record.get('date'),
                'channel': record.get('channel'),
                'spend': record.get('spend', 0),
                'impressions': record.get('impressions', 0),
                'clicks': record.get('clicks', 0),
                'conversions': record.get('conversions', 0),
                'revenue': record.get('revenue', 0),
                'roi': record.get('roi') or (record.get('revenue', 0) / record.get('spend', 1) if record.get('spend', 0) > 0 else 0)
            })

        # Use ML prediction
        prediction_result = predict_budget_allocation(user_id, data)

        if 'error' in prediction_result:
            return generate_rule_based_recommendations(total_budget, current_data)

        allocations = prediction_result['allocations']

        # Calculate dollar amounts
        recommendations = {}
        channels = [
            ('paid_search', 'Paid Search'),
            ('social_media', 'Social Media'),
            ('email', 'Email Marketing'),
            ('display', 'Display Ads'),
            ('content_seo', 'Content/SEO')
        ]

        for key, name in channels:
            percentage = allocations.get(key, 20.0)
            amount = total_budget * percentage / 100
            recommendations[key] = {
                'name': name,
                'percentage': percentage,
                'amount': round(amount, 2),
                'confidence': 'high' if prediction_result.get('model_id') else 'medium'
            }

        return {
            'recommendations': recommendations,
            'total_budget': total_budget,
            'method': 'ml_model',
            'model_id': prediction_result.get('model_id')
        }

    except Exception as e:
        return {'error': str(e)}

def generate_rule_based_recommendations(total_budget, current_data):
    """Fallback rule-based budget recommendations"""
    # Simple rules based on typical marketing budget allocation
    base_allocations = {
        'paid_search': 30,
        'social_media': 25,
        'email': 20,
        'display': 15,
        'content_seo': 10
    }

    recommendations = {}
    channels = [
        ('paid_search', 'Paid Search'),
        ('social_media', 'Social Media'),
        ('email', 'Email Marketing'),
        ('display', 'Display Ads'),
        ('content_seo', 'Content/SEO')
    ]

    for key, name in channels:
        percentage = base_allocations.get(key, 20)
        amount = total_budget * percentage / 100
        recommendations[key] = {
            'name': name,
            'percentage': percentage,
            'amount': round(amount, 2),
            'confidence': 'low'
        }

    return {
        'recommendations': recommendations,
        'total_budget': total_budget,
        'method': 'rule_based'
    }


# Channel-Specific Model Training Functions

def train_channel_specific_model(channel, user_id, historical_data):
    """Train a channel-specific ML model for budget optimization"""
    try:
        if channel not in CHANNEL_CONFIG:
            return {'error': f'Invalid channel: {channel}'}

        config = CHANNEL_CONFIG[channel]
        df = pd.DataFrame(historical_data)

        # Ensure all required features exist
        for feature in config['features']:
            if feature not in df.columns:
                df[feature] = np.random.uniform(0.1, 100, len(df))

        # Handle missing values
        df = df.fillna(df.mean(numeric_only=True))

        # Select features and target
        X = df[config['features']]
        y = df[config['target']]

        # Require minimum data points
        if len(df) < 10:
            return {'error': f'Insufficient data for {channel}. Need at least 10 data points.'}

        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

        # Scale features
        scaler = StandardScaler()
        X_train_scaled = scaler.fit_transform(X_train)
        X_test_scaled = scaler.transform(X_test)

        # Train multiple models and select best
        models_to_train = {
            'Linear Regression': LinearRegression(),
            'Random Forest': RandomForestRegressor(n_estimators=100, random_state=42, max_depth=10),
            'Gradient Boosting': GradientBoostingRegressor(n_estimators=100, random_state=42)
        }

        best_model = None
        best_score = -np.inf
        best_model_name = None
        model_scores = {}

        for name, model in models_to_train.items():
            model.fit(X_train_scaled, y_train)
            y_pred = model.predict(X_test_scaled)

            r2 = r2_score(y_test, y_pred)
            mae = mean_absolute_error(y_test, y_pred)
            rmse = np.sqrt(mean_squared_error(y_test, y_pred))

            model_scores[name] = {'r2_score': r2, 'mae': mae, 'rmse': rmse}

            if r2 > best_score:
                best_score = r2
                best_model = model
                best_model_name = name

        # Prepare model artifacts
        model_artifacts = {
            'model': best_model,
            'scaler': scaler,
            'feature_columns': config['features'],
            'target_column': config['target']
        }

        model_buffer = io.BytesIO()
        joblib.dump(model_artifacts, model_buffer)
        model_binary = model_buffer.getvalue()

        # Save to database
        model_doc = {
            'user_id': user_id,
            'channel': channel,
            'model_type': best_model_name,
            'model_data': model_binary,
            'feature_columns': config['features'],
            'target_column': config['target'],
            'metrics': model_scores[best_model_name],
            'training_date': datetime.utcnow(),
            'data_points': len(df),
            'all_model_scores': model_scores
        }

        models_collection = get_ml_models_collection()
        result = models_collection.insert_one(model_doc)

        return {
            'model_id': str(result.inserted_id),
            'channel': channel,
            'model_type': best_model_name,
            'metrics': model_scores[best_model_name],
            'all_models': model_scores,
            'data_points': len(df),
            'status': 'success'
        }

    except Exception as e:
        return {'error': str(e), 'channel': channel, 'status': 'failed'}


def predict_channel_roi(channel, user_id, input_features):
    """Predict ROI for a specific channel"""
    try:
        if channel not in CHANNEL_CONFIG:
            return {'error': f'Invalid channel: {channel}'}

        models_collection = get_ml_models_collection()
        model_doc = models_collection.find_one({
            'user_id': user_id,
            'channel': channel
        }, sort=[('training_date', -1)])

        if not model_doc:
            return {'error': f'No trained model found for {channel}'}

        # Load model artifacts
        model_artifacts = joblib.load(io.BytesIO(model_doc['model_data']))
        model = model_artifacts['model']
        scaler = model_artifacts['scaler']
        feature_cols = model_artifacts['feature_columns']

        # Prepare input
        input_array = np.array([[input_features.get(col, 0.0) for col in feature_cols]])
        input_scaled = scaler.transform(input_array)

        # Make prediction
        prediction = model.predict(input_scaled)[0]

        return {
            'channel': channel,
            'predicted_roi': float(prediction),
            'input_features': {col: input_features.get(col, 0.0) for col in feature_cols},
            'model_confidence': float(model_doc['metrics'].get('r2_score', 0)),
            'model_type': model_doc.get('model_type', 'Unknown'),
            'status': 'success'
        }

    except Exception as e:
        return {'error': str(e), 'channel': channel, 'status': 'failed'}


def predict_all_channels(user_id, budget_allocation):
    """Predict ROI for all channels given budget allocation"""
    try:
        predictions = {}
        for channel in CHANNEL_CONFIG.keys():
            channel_budget = budget_allocation.get(channel, 0)
            if channel_budget > 0:
                features = {'spend': channel_budget}
                pred = predict_channel_roi(channel, user_id, features)
                predictions[channel] = pred

        return {'predictions': predictions, 'status': 'success'}

    except Exception as e:
        return {'error': str(e), 'status': 'failed'}


def get_channel_model_info(channel, user_id):
    """Get information about a trained channel model"""
    try:
        if channel not in CHANNEL_CONFIG:
            return {'error': f'Invalid channel: {channel}'}

        models_collection = get_ml_models_collection()
        model_doc = models_collection.find_one({
            'user_id': user_id,
            'channel': channel
        }, sort=[('training_date', -1)])

        if not model_doc:
            return {'error': f'No trained model found for {channel}', 'channel': channel}

        return {
            'channel': channel,
            'model_type': model_doc.get('model_type'),
            'metrics': model_doc.get('metrics', {}),
            'all_model_scores': model_doc.get('all_model_scores', {}),
            'training_date': model_doc.get('training_date', '').isoformat() if hasattr(model_doc.get('training_date', ''), 'isoformat') else str(model_doc.get('training_date', '')),
            'feature_columns': model_doc.get('feature_columns', []),
            'data_points': model_doc.get('data_points', 0),
            'status': 'success'
        }

    except Exception as e:
        return {'error': str(e), 'channel': channel, 'status': 'failed'}


def list_trained_channels(user_id):
    """List all channels that have trained models for a user"""
    try:
        models_collection = get_ml_models_collection()
        
        trained_channels = {}
        for channel in CHANNEL_CONFIG.keys():
            model_doc = models_collection.find_one({
                'user_id': user_id,
                'channel': channel
            }, sort=[('training_date', -1)])

            if model_doc:
                trained_channels[channel] = {
                    'model_type': model_doc.get('model_type'),
                    'training_date': model_doc.get('training_date', '').isoformat() if hasattr(model_doc.get('training_date', ''), 'isoformat') else str(model_doc.get('training_date', '')),
                    'metrics': model_doc.get('metrics', {}),
                    'data_points': model_doc.get('data_points', 0)
                }

        return {
            'trained_channels': trained_channels,
            'total_trained': len(trained_channels),
            'status': 'success'
        }

    except Exception as e:
        return {'error': str(e), 'status': 'failed'}