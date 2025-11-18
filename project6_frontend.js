import React, { useState } from 'react';
import axios from 'axios';
import { BarChart3, TrendingUp, FileText, Smile, Frown, Meh } from 'lucide-react';
import './App.css';

const API_URL = 'http://localhost:5000';

function App() {
  const [activeTab, setActiveTab] = useState('single');
  const [singleText, setSingleText] = useState('');
  const [batchTexts, setBatchTexts] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [batchResult, setBatchResult] = useState(null);

  const handleAnalyzeSingle = async () => {
    if (!singleText.trim()) {
      alert('Please enter some text');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await axios.post(`${API_URL}/analyze`, {
        text: singleText
      });
      setResult(response.data);
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeBatch = async () => {
    const texts = batchTexts.split('\n').filter(t => t.trim());

    if (texts.length === 0) {
      alert('Please enter some texts (one per line)');
      return;
    }

    setLoading(true);
    setBatchResult(null);

    try {
      const response = await axios.post(`${API_URL}/batch-analyze`, {
        texts: texts
      });
      setBatchResult(response.data);
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return <Smile size={48} color="#28a745" />;
      case 'negative':
        return <Frown size={48} color="#dc3545" />;
      default:
        return <Meh size={48} color="#ffc107" />;
    }
  };

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return '#28a745';
      case 'negative':
        return '#dc3545';
      default:
        return '#ffc107';
    }
  };

  return (
    <div className="app">
      <div className="container">
        {/* Header */}
        <div className="header">
          <BarChart3 size={48} />
          <h1>Sentiment Analysis Dashboard</h1>
          <p>Real-time NLP with BERT Transformers</p>
        </div>

        {/* Navigation */}
        <div className="nav-tabs">
          <button
            className={activeTab === 'single' ? 'active' : ''}
            onClick={() => setActiveTab('single')}
          >
            <FileText size={18} /> Single Text
          </button>
          <button
            className={activeTab === 'batch' ? 'active' : ''}
            onClick={() => setActiveTab('batch')}
          >
            <TrendingUp size={18} /> Batch Analysis
          </button>
        </div>

        {/* Content */}
        <div className="content">
          {/* Single Text Analysis */}
          {activeTab === 'single' && (
            <div className="single-section">
              <h3>Analyze Single Text</h3>
              
              <textarea
                className="text-input"
                rows={6}
                placeholder="Enter text to analyze sentiment... (e.g., customer review, tweet, feedback)"
                value={singleText}
                onChange={(e) => setSingleText(e.target.value)}
              />

              <button
                className="analyze-btn"
                onClick={handleAnalyzeSingle}
                disabled={loading}
              >
                {loading ? 'Analyzing...' : 'Analyze Sentiment'}
              </button>

              {result && (
                <div className="result-card">
                  <div className="sentiment-header">
                    {getSentimentIcon(result.sentiment)}
                    <h2 style={{ color: getSentimentColor(result.sentiment) }}>
                      {result.sentiment.toUpperCase()}
                    </h2>
                  </div>

                  <div className="metrics-grid">
                    <div className="metric-card">
                      <span className="metric-label">Confidence</span>
                      <span className="metric-value">
                        {(result.confidence * 100).toFixed(1)}%
                      </span>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${result.confidence * 100}%`,
                            background: getSentimentColor(result.sentiment)
                          }}
                        ></div>
                      </div>
                    </div>

                    <div className="metric-card">
                      <span className="metric-label">Sentiment Score</span>
                      <span className="metric-value">
                        {result.score.toFixed(2)}
                      </span>
                    </div>

                    <div className="metric-card">
                      <span className="metric-label">Dominant Emotion</span>
                      <span className="metric-value emotion-badge">
                        {result.dominant_emotion}
                      </span>
                    </div>
                  </div>

                  {result.emotions && (
                    <div className="emotions-section">
                      <h4>Emotion Breakdown</h4>
                      <div className="emotions-grid">
                        {Object.entries(result.emotions).map(([emotion, score]) => (
                          <div key={emotion} className="emotion-item">
                            <span className="emotion-label">{emotion}</span>
                            <div className="emotion-bar">
                              <div
                                className="emotion-fill"
                                style={{ width: `${score * 100}%` }}
                              ></div>
                            </div>
                            <span className="emotion-score">
                              {(score * 100).toFixed(0)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="analyzed-text">
                    <strong>Analyzed Text:</strong>
                    <p>{result.text}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Batch Analysis */}
          {activeTab === 'batch' && (
            <div className="batch-section">
              <h3>Batch Analysis</h3>
              <p className="hint">Enter one text per line (up to 100 texts)</p>

              <textarea
                className="text-input"
                rows={10}
                placeholder="Enter multiple texts (one per line)&#10;Example:&#10;This product is amazing!&#10;I'm disappointed with the service.&#10;It's okay, nothing special."
                value={batchTexts}
                onChange={(e) => setBatchTexts(e.target.value)}
              />

              <button
                className="analyze-btn"
                onClick={handleAnalyzeBatch}
                disabled={loading}
              >
                {loading ? 'Analyzing...' : 'Analyze Batch'}
              </button>

              {batchResult && (
                <div className="batch-results">
                  <div className="summary-section">
                    <h3>Summary Statistics</h3>
                    <div className="stats-grid">
                      <div className="stat-card positive">
                        <Smile size={32} />
                        <div className="stat-info">
                          <span className="stat-label">Positive</span>
                          <span className="stat-value">
                            {batchResult.summary.positive_count}
                          </span>
                          <span className="stat-percent">
                            {batchResult.summary.positive_percentage}%
                          </span>
                        </div>
                      </div>

                      <div className="stat-card neutral">
                        <Meh size={32} />
                        <div className="stat-info">
                          <span className="stat-label">Neutral</span>
                          <span className="stat-value">
                            {batchResult.summary.neutral_count}
                          </span>
                          <span className="stat-percent">
                            {batchResult.summary.neutral_percentage}%
                          </span>
                        </div>
                      </div>

                      <div className="stat-card negative">
                        <Frown size={32} />
                        <div className="stat-info">
                          <span className="stat-label">Negative</span>
                          <span className="stat-value">
                            {batchResult.summary.negative_count}
                          </span>
                          <span className="stat-percent">
                            {batchResult.summary.negative_percentage}%
                          </span>
                        </div>
                      </div>

                      <div className="stat-card total">
                        <BarChart3 size={32} />
                        <div className="stat-info">
                          <span className="stat-label">Total</span>
                          <span className="stat-value">
                            {batchResult.summary.total_texts}
                          </span>
                          <span className="stat-percent">texts</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="results-table">
                    <h3>Detailed Results</h3>
                    <table>
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Text</th>
                          <th>Sentiment</th>
                          <th>Confidence</th>
                          <th>Emotion</th>
                        </tr>
                      </thead>
                      <tbody>
                        {batchResult.results.map((r, idx) => (
                          <tr key={idx}>
                            <td>{idx + 1}</td>
                            <td className="text-cell">{r.text}</td>
                            <td>
                              <span
                                className={`sentiment-badge ${r.sentiment}`}
                                style={{ background: getSentimentColor(r.sentiment) }}
                              >
                                {r.sentiment}
                              </span>
                            </td>
                            <td>{(r.confidence * 100).toFixed(1)}%</td>
                            <td>
                              <span className="emotion-tag">
                                {r.dominant_emotion}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="footer">
          <p>Built with ❤️ by Uday Kumar | Powered by BERT & Transformers</p>
        </div>
      </div>
    </div>
  );
}

export default App;