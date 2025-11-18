import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from transformers import pipeline, AutoTokenizer, AutoModelForSequenceClassification
import pandas as pd
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'csv', 'txt'}
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024

# Load sentiment analysis model
sentiment_analyzer = None
emotion_classifier = None

def load_models():
    """Load sentiment analysis models"""
    global sentiment_analyzer, emotion_classifier
    
    try:
        print("Loading sentiment analysis models...")
        
        # Sentiment analysis
        sentiment_analyzer = pipeline(
            "sentiment-analysis",
            model="distilbert-base-uncased-finetuned-sst-2-english"
        )
        
        # Emotion classification
        emotion_classifier = pipeline(
            "text-classification",
            model="j-hartmann/emotion-english-distilroberta-base",
            return_all_scores=True
        )
        
        print("✅ Models loaded successfully!")
        
    except Exception as e:
        print(f"❌ Error loading models: {e}")

load_models()

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def analyze_sentiment(text):
    """Analyze sentiment of text"""
    try:
        result = sentiment_analyzer(text[:512])[0]  # Limit text length
        
        label = result['label'].lower()
        score = result['score']
        
        # Convert to positive/negative/neutral
        if label == 'positive':
            sentiment_score = score
        else:
            sentiment_score = -score
        
        if sentiment_score > 0.3:
            sentiment = 'positive'
        elif sentiment_score < -0.3:
            sentiment = 'negative'
        else:
            sentiment = 'neutral'
        
        return sentiment, sentiment_score, score
        
    except Exception as e:
        return 'neutral', 0.0, 0.5

def analyze_emotions(text):
    """Analyze emotions in text"""
    try:
        results = emotion_classifier(text[:512])[0]
        
        emotions = {}
        for item in results:
            emotions[item['label']] = item['score']
        
        # Get dominant emotion
        dominant = max(results, key=lambda x: x['score'])
        
        return emotions, dominant['label']
        
    except Exception as e:
        return {}, 'neutral'

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'message': 'Sentiment Analysis API running',
        'models_loaded': sentiment_analyzer is not None
    })

@app.route('/analyze', methods=['POST'])
def analyze():
    """Analyze sentiment of single text"""
    try:
        data = request.get_json()
        text = data.get('text', '')
        
        if not text:
            return jsonify({'error': 'No text provided'}), 400
        
        # Analyze sentiment
        sentiment, score, confidence = analyze_sentiment(text)
        
        # Analyze emotions
        emotions, dominant_emotion = analyze_emotions(text)
        
        return jsonify({
            'text': text[:200],  # Return first 200 chars
            'sentiment': sentiment,
            'score': float(score),
            'confidence': float(confidence),
            'emotions': emotions,
            'dominant_emotion': dominant_emotion
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/batch-analyze', methods=['POST'])
def batch_analyze():
    """Analyze multiple texts"""
    try:
        data = request.get_json()
        texts = data.get('texts', [])
        
        if not texts:
            return jsonify({'error': 'No texts provided'}), 400
        
        results = []
        sentiment_counts = {'positive': 0, 'negative': 0, 'neutral': 0}
        
        for text in texts[:100]:  # Limit to 100 texts
            sentiment, score, confidence = analyze_sentiment(text)
            emotions, dominant_emotion = analyze_emotions(text)
            
            sentiment_counts[sentiment] += 1
            
            results.append({
                'text': text[:100],
                'sentiment': sentiment,
                'score': float(score),
                'confidence': float(confidence),
                'dominant_emotion': dominant_emotion
            })
        
        # Calculate summary statistics
        positive_pct = (sentiment_counts['positive'] / len(texts)) * 100
        negative_pct = (sentiment_counts['negative'] / len(texts)) * 100
        neutral_pct = (sentiment_counts['neutral'] / len(texts)) * 100
        
        return jsonify({
            'results': results,
            'summary': {
                'total_texts': len(texts),
                'positive_count': sentiment_counts['positive'],
                'negative_count': sentiment_counts['negative'],
                'neutral_count': sentiment_counts['neutral'],
                'positive_percentage': round(positive_pct, 2),
                'negative_percentage': round(negative_pct, 2),
                'neutral_percentage': round(neutral_pct, 2)
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/analyze-file', methods=['POST'])
def analyze_file():
    """Analyze CSV file of texts"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': 'Invalid file type. Use CSV or TXT'}), 400
        
        # Save file
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Read file
        if filename.endswith('.csv'):
            df = pd.read_csv(filepath)
            # Assume first column contains text
            texts = df.iloc[:, 0].tolist()
        else:
            with open(filepath, 'r', encoding='utf-8') as f:
                texts = f.readlines()
        
        # Clean up
        os.remove(filepath)
        
        # Analyze texts
        results = []
        for text in texts[:500]:  # Limit to 500 texts
            sentiment, score, confidence = analyze_sentiment(str(text))
            results.append({
                'text': str(text)[:100],
                'sentiment': sentiment,
                'score': float(score)
            })
        
        # Summary
        sentiments = [r['sentiment'] for r in results]
        summary = {
            'total': len(results),
            'positive': sentiments.count('positive'),
            'negative': sentiments.count('negative'),
            'neutral': sentiments.count('neutral')
        }
        
        return jsonify({
            'summary': summary,
            'results': results[:100]  # Return first 100
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("=" * 60)
    print("📊 Sentiment Analysis Dashboard")
    print("=" * 60)
    print("📡 API: http://localhost:5000")
    print(f"🤖 Models: {'Loaded ✅' if sentiment_analyzer else 'Not Loaded ❌'}")
    print("=" * 60)
    
    app.run(debug=True, host='0.0.0.0', port=5000)