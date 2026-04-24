# 🔍 PlagiarismGuard — Text & Image Plagiarism Detection System

A full-stack ML-powered plagiarism detection system with a React frontend and Python Flask backend.

---

## 📁 Project Structure

```
plagiarism-detector/
├── backend/
│   ├── app.py              # Flask API with ML algorithms
│   └── requirements.txt    # Python dependencies
└── frontend/
    ├── src/
    │   ├── App.jsx         # Full React UI
    │   └── main.jsx        # Entry point
    ├── index.html          # HTML shell
    ├── package.json        # Node dependencies
    └── vite.config.js      # Vite config + proxy
```

---

## ⚙️ Setup & Run

### Backend (Python Flask)

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start server (runs on http://localhost:5000)
python app.py
```

### Frontend (React + Vite)

```bash
cd frontend

# Install dependencies
npm install

# Start dev server (runs on http://localhost:3000)
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## 🧠 ML Algorithms Used

### Text Plagiarism Detection

| Algorithm | Weight | Description |
|-----------|--------|-------------|
| **TF-IDF + Cosine Similarity** | 35% | Term frequency-inverse document frequency vectorization with cosine distance |
| **Jaccard Similarity** | 25% | Set intersection over union of word tokens |
| **N-Gram Analysis** (4-gram) | 25% | Character n-gram overlap between documents |
| **LCS Sentence Matching** | 15% | Longest common subsequence at sentence level |

### Image Plagiarism Detection

| Algorithm | Weight | Description |
|-----------|--------|-------------|
| **SHA-256 Hash** | Priority | Exact byte-for-byte duplicate detection |
| **Byte Histogram Cosine** | 50% | Color/intensity distribution comparison |
| **Byte Sampling** | 30% | Uniform sample point comparison |
| **File Size Similarity** | 20% | Ratio-based size comparison |

### Verdict Scale

| Score | Verdict |
|-------|---------|
| ≥ 75% | 🔴 High Plagiarism |
| 45–74% | 🟠 Moderate Plagiarism |
| 20–44% | 🟡 Low Similarity |
| < 20% | 🟢 Original |

---

## 🌐 API Endpoints

### `POST /api/detect/text`
Compare two text documents.
```json
{
  "text1": "First document content...",
  "text2": "Second document content..."
}
```

### `POST /api/detect/image`
Compare two images (base64 encoded).
```json
{
  "image1": "data:image/png;base64,...",
  "image2": "data:image/png;base64,..."
}
```

### `POST /api/detect/multi-text`
Compare one source against multiple documents.
```json
{
  "source": "Source document...",
  "documents": [
    { "name": "Doc 1", "text": "..." },
    { "name": "Doc 2", "text": "..." }
  ]
}
```

### `GET /api/health`
Check if the server is running.

---

## 🎯 Features

- **3 Detection Modes**: Text-to-text, image-to-image, one-to-many multi-document
- **Matching Phrase Extraction**: Highlights exact matching phrases
- **Sentence-Level Analysis**: Shows which sentences have highest overlap
- **Visual Score Gauges**: Circular SVG gauges with color-coded severity
- **Drag-and-Drop Images**: Easy image upload interface
- **Sample Text Buttons**: Quick test with pre-loaded samples
- **No External ML Dependencies**: Pure Python stdlib + numpy only

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite 5 |
| Backend | Python 3.10+, Flask 3.0 |
| Styling | Inline CSS, Space Mono + Inter fonts |
| Algorithms | TF-IDF, Cosine Similarity, Jaccard, N-gram, LCS, SHA-256, Histograms |
| CORS | flask-cors |

---

## 📊 Future Enhancements

- [ ] Add sentence-transformer embeddings (BERT/SBERT)
- [ ] Add SSIM for image comparison (requires PIL)
- [ ] Add perceptual hash (pHash) with PIL
- [ ] Database storage for document history
- [ ] URL-based document fetching
- [ ] PDF and DOCX file upload support
- [ ] Export reports as PDF
