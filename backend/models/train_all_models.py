"""
Training Orchestrator Script
Runs all channel-specific model training notebooks and saves trained models
Usage: python train_all_models.py
"""

import os
import sys
import json
import subprocess
from datetime import datetime

# Optional dependencies
try:
    import papermill as pm  # type: ignore
    HAS_PAPERMILL = True
except ImportError:
    HAS_PAPERMILL = False

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')

def train_channels_via_notebooks():
    """
    Execute Jupyter notebooks for each channel model training
    Requires: jupyter notebook, papermill, or nbconvert
    """
    notebook_dir = os.path.join(os.path.dirname(__file__), 'notebooks')
    notebooks = [
        '01_paid_search_model.ipynb',
        '02_social_media_model.ipynb',
        '03_email_marketing_model.ipynb',
        '04_display_ads_model.ipynb',
        '05_content_seo_model.ipynb'
    ]
    
    channels = ['paid_search', 'social_media', 'email_marketing', 'display_ads', 'content_seo']
    results = {}
    
    print("=" * 80)
    print("Channel-Specific Model Training Orchestrator")
    print("=" * 80)
    print(f"Training Directory: {notebook_dir}")
    print(f"Notebooks to Execute: {len(notebooks)}")
    print()
    
    for i, (notebook, channel) in enumerate(zip(notebooks, channels)):
        notebook_path = os.path.join(notebook_dir, notebook)
        print(f"\n[{i+1}/{len(notebooks)}] Training {channel}...")
        print(f"Notebook: {notebook_path}")
        
        if not os.path.exists(notebook_path):
            print(f"  ✗ ERROR: Notebook not found at {notebook_path}")
            results[channel] = {'status': 'failed', 'error': 'Notebook not found'}
            continue
        
        try:
            # Try using papermill if available
            if HAS_PAPERMILL:
                print("  → Executing with papermill...")
                pm.execute_notebook(
                    notebook_path,
                    os.path.join(notebook_dir, f'{channel}_output.ipynb'),
                    parameters={},
                    kernel_name='python3'
                )
                print(f"  ✓ {channel} model training completed")
                results[channel] = {'status': 'success', 'timestamp': datetime.utcnow().isoformat()}
            else:
                # Fallback to using nbconvert
                print("  → Executing with jupyter nbconvert...")
                os.system(f'jupyter nbconvert --to notebook --execute "{notebook_path}"')
                print(f"  ✓ {channel} model training completed")
                results[channel] = {'status': 'success', 'timestamp': datetime.utcnow().isoformat()}
        
        except Exception as e:
            print(f"  ✗ Error training {channel}: {str(e)}")
            results[channel] = {'status': 'failed', 'error': str(e)}
    
    return results


def train_channels_programmatically():
    """
    Train channel models directly via Python API
    More reliable than notebook execution
    """
    from marketingapp.utils.ml_utils import train_channel_specific_model
    import numpy as np
    import pandas as pd
    
    channels_config = {
        'paid_search': {
            'features': ['spend', 'clicks', 'conversions', 'ctr', 'cpc'],
            'samples': 100
        },
        'social_media': {
            'features': ['spend', 'impressions', 'engagements', 'followers_gained', 'cpc', 'engagement_rate', 'conversion_rate'],
            'samples': 100
        },
        'email_marketing': {
            'features': ['spend', 'subscriber_count', 'emails_sent', 'open_rate', 'click_rate', 'conversion_rate', 'unsubscribe_rate'],
            'samples': 100
        },
        'display_ads': {
            'features': ['spend', 'impressions', 'clicks', 'conversions', 'ctr', 'cpc', 'viewability_rate'],
            'samples': 100
        },
        'content_seo': {
            'features': ['spend', 'content_pieces', 'organic_traffic', 'keyword_rankings', 'backlinks_gained', 'organic_conversions', 'time_on_page'],
            'samples': 100
        }
    }
    
    results = {}
    admin_user_id = 'demo_admin'  # Replace with actual test user
    
    print("\n" + "=" * 80)
    print("Channel-Specific Model Training (Programmatic)")
    print("=" * 80)
    print()
    
    for i, (channel, config) in enumerate(channels_config.items()):
        print(f"\n[{i+1}/{len(channels_config)}] Training {channel.replace('_', ' ').title()}...")
        
        try:
            # Generate sample data for training
            np.random.seed(42)
            data = []
            for _ in range(config['samples']):
                record = {feature: np.random.uniform(0.1, 1000, 1)[0] for feature in config['features']}
                record['roi'] = np.random.uniform(1, 20, 1)[0]
                record['channel'] = channel
                data.append(record)
            
            # Train model
            result = train_channel_specific_model(channel, admin_user_id, data)
            
            if 'error' not in result and result.get('status') != 'failed':
                print(f"  ✓ Model trained successfully")
                print(f"    - Model Type: {result.get('model_type')}")
                print(f"    - R² Score: {result.get('metrics', {}).get('r2_score', 'N/A')}")
                print(f"    - Data Points: {result.get('data_points')}")
                results[channel] = {'status': 'success', 'timestamp': datetime.utcnow().isoformat(), **result}
            else:
                print(f"  ✗ Failed to train model")
                error_msg = result.get('error', 'Unknown error')
                print(f"    Error: {error_msg}")
                results[channel] = {'status': 'failed', 'error': error_msg}
        
        except Exception as e:
            print(f"  ✗ Exception during training: {str(e)}")
            results[channel] = {'status': 'failed', 'error': str(e)}
    
    return results


def save_training_report(results):
    """Save training results to a JSON report"""
    report = {
        'timestamp': datetime.utcnow().isoformat(),
        'training_method': 'programmatic',
        'total_channels': len(results),
        'successful': sum(1 for r in results.values() if r.get('status') == 'success'),
        'failed': sum(1 for r in results.values() if r.get('status') == 'failed'),
        'results': results
    }
    
    report_path = os.path.join(os.path.dirname(__file__), 'models', f'training_report_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json')
    os.makedirs(os.path.dirname(report_path), exist_ok=True)
    
    with open(report_path, 'w') as f:
        json.dump(report, f, indent=2, default=str)
    
    print(f"\n✓ Training Report saved to: {report_path}")
    return report


def print_summary(results):
    """Print summary of training results"""
    print("\n" + "=" * 80)
    print("Training Summary")
    print("=" * 80)
    
    successful = sum(1 for r in results.values() if r.get('status') == 'success')
    failed = sum(1 for r in results.values() if r.get('status') == 'failed')
    
    print(f"\nTotal Channels: {len(results)}")
    print(f"Successful: {successful}")
    print(f"Failed: {failed}")
    
    print("\nChannel Results:")
    for channel, result in results.items():
        status_symbol = "✓" if result.get('status') == 'success' else "✗"
        print(f"  {status_symbol} {channel.replace('_', ' ').title()}: {result.get('status')}")
        
        if result.get('status') == 'success':
            metrics = result.get('metrics', {})
            if metrics:
                print(f"      R² Score: {metrics.get('r2_score', 'N/A'):.4f}")
                print(f"      MAE: {metrics.get('mae', 'N/A'):.4f}")
                print(f"      RMSE: {metrics.get('rmse', 'N/A'):.4f}")
        else:
            print(f"      Error: {result.get('error', 'Unknown error')}")
    
    print("\n" + "=" * 80)


if __name__ == '__main__':
    print("Starting Model Training Orchestration...\n")
    
    # Use programmatic approach (more reliable)
    results = train_channels_programmatically()
    
    # Save report
    report = save_training_report(results)
    
    # Print summary
    print_summary(results)
    
    # Exit with appropriate code
    failed_count = sum(1 for r in results.values() if r.get('status') == 'failed')
    sys.exit(0 if failed_count == 0 else 1)
