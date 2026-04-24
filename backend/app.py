from flask import Flask, request, jsonify
from flask_cors import CORS
import re, math, hashlib, base64
from collections import Counter
from difflib import SequenceMatcher

app = Flask(__name__)
CORS(app)

# ══════════════════════════════════════════════════════════════════
#  TEXT UTILITIES
# ══════════════════════════════════════════════════════════════════

STOP_WORDS = set([
    'a','an','the','and','or','but','in','on','at','to','for','of','with',
    'is','are','was','were','be','been','being','have','has','had','do','does',
    'did','will','would','could','should','may','might','shall','can','this',
    'that','these','those','it','its','i','you','he','she','we','they','my',
    'your','his','her','our','their','not','no','nor','so','yet','both','either',
    'from','by','as','if','then','than','too','very','just','about','up','out',
    'what','which','who','when','where','how','all','each','more','also','into'
])

def tokenize(text):
    text = text.lower()
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    return [t for t in text.split() if t]

def clean_tokens(tokens):
    return [t for t in tokens if t not in STOP_WORDS and len(t) > 2]

def sentences(text):
    return [s.strip() for s in re.split(r'(?<=[.!?])\s+', text) if s.strip()]

def cosine(v1, v2):
    if not v1 or not v2: return 0.0
    dot = sum(a * b for a, b in zip(v1, v2))
    m1 = math.sqrt(sum(a*a for a in v1))
    m2 = math.sqrt(sum(b*b for b in v2))
    return dot / (m1 * m2) if m1 and m2 else 0.0

def tfidf_vectors(docs):
    tokenized = [clean_tokens(tokenize(d)) for d in docs]
    vocab = sorted(set(t for d in tokenized for t in d))
    N = len(docs)
    if not vocab:
        return [[]] * N, []
    idf = {w: math.log((N+1)/(sum(1 for d in tokenized if w in d)+1))+1 for w in vocab}
    vecs = []
    for doc in tokenized:
        tf = Counter(doc); total = max(len(doc), 1)
        vecs.append([tf.get(w,0)/total*idf[w] for w in vocab])
    return vecs, vocab

def jaccard(t1, t2):
    s1 = set(clean_tokens(tokenize(t1))); s2 = set(clean_tokens(tokenize(t2)))
    if not s1 and not s2: return 0.0
    return len(s1 & s2) / len(s1 | s2)

def ngram_sim(t1, t2, n=4):
    def ng(t):
        t = re.sub(r'\s+', ' ', t.lower())
        return Counter(t[i:i+n] for i in range(len(t)-n+1))
    c1, c2 = ng(t1), ng(t2)
    if not c1 or not c2: return 0.0
    return sum((c1 & c2).values()) / max(sum(c1.values()), sum(c2.values()))

def difflib_sim(t1, t2):
    return SequenceMatcher(None, t1.lower()[:3000], t2.lower()[:3000]).ratio()

def fingerprint_sim(t1, t2, k=5, w=4):
    def fps(text):
        toks = tokenize(text)
        if len(toks) < k: return set()
        kgs = [' '.join(toks[i:i+k]) for i in range(len(toks)-k+1)]
        hs = [hash(kg) & 0xFFFFFFFF for kg in kgs]
        fp = set()
        for i in range(len(hs)-w+1): fp.add(min(hs[i:i+w]))
        return fp
    f1, f2 = fps(t1), fps(t2)
    if not f1 or not f2: return 0.0
    return len(f1 & f2) / len(f1 | f2)

def sentence_overlap(t1, t2):
    s1 = [s.lower().strip() for s in sentences(t1) if len(s) > 20]
    s2 = [s.lower().strip() for s in sentences(t2) if len(s) > 20]
    if not s1: return 0.0
    matches = sum(1 for s in s1 if any(SequenceMatcher(None,s,s2_).ratio()>0.82 for s2_ in s2))
    return matches / len(s1)

def style_sim(t1, t2):
    def feats(t):
        ws = tokenize(t); ss = sentences(t)
        if not ws or not ss: return None
        asl = len(ws)/len(ss); awl = sum(len(w) for w in ws)/len(ws)
        vr = len(set(ws))/len(ws); pr = len(re.findall(r'[,;:]',t))/max(len(ws),1)
        return [asl, awl, vr, pr]
    f1, f2 = feats(t1), feats(t2)
    if not f1 or not f2: return 0.0
    diffs = [abs(a-b)/max(abs(a)+abs(b),0.001) for a,b in zip(f1,f2)]
    return 1.0 - sum(diffs)/len(diffs)

def highlight_sentences(t1, t2):
    s2l = sentences(t2)
    result = []
    for sent in sentences(t1):
        if len(sent) < 15: continue
        best = max((SequenceMatcher(None,sent.lower(),s.lower()).ratio() for s in s2l), default=0)
        result.append({'sentence': sent, 'similarity': round(best,3), 'flagged': best>0.7})
    return result[:20]

def matching_phrases(t1, t2, min_words=5):
    w1, w2 = tokenize(t1), tokenize(t2)
    joined2 = ' '.join(w2); found = []; seen = set()
    for i in range(len(w1)-min_words+1):
        for length in range(min(min_words+4, len(w1)-i), min_words-1, -1):
            phrase = ' '.join(w1[i:i+length])
            if phrase in joined2 and phrase not in seen:
                seen.add(phrase); found.append({'phrase': phrase, 'words': length}); break
    return sorted(found, key=lambda x: -x['words'])[:12]

def flesch_score(text):
    ws = tokenize(text); ss = sentences(text)
    if not ws or not ss: return 0
    def syl(w): return max(len(re.findall(r'[aeiou]', w.lower())), 1)
    sylls = sum(syl(w) for w in ws)
    return round(206.835 - 1.015*(len(ws)/len(ss)) - 84.6*(sylls/len(ws)), 1)

def top_words(text, n=10):
    return [{'word': w, 'count': c} for w,c in Counter(clean_tokens(tokenize(text))).most_common(n)]

def verdict(score):
    if score >= 75: return 'High Plagiarism', 'high'
    if score >= 45: return 'Moderate Plagiarism', 'medium'
    if score >= 20: return 'Low Similarity', 'low'
    return 'Original', 'none'

# ══════════════════════════════════════════════════════════════════
#  IMAGE UTILITIES
# ══════════════════════════════════════════════════════════════════

def decode_b64(s):
    if ',' in s: s = s.split(',',1)[1]
    return base64.b64decode(s)

def byte_histogram(b, bins=128):
    hist = [0]*bins; sz = 256//bins
    for byte in b: hist[byte//sz] += 1
    total = max(len(b),1)
    return [v/total for v in hist]

def dct_hash_approx(b, size=64):
    if len(b) < size: return [0]*size
    step = max(1, len(b)//size)
    sampled = [b[i*step] for i in range(size)]
    mean = sum(sampled)/size
    return [1 if v >= mean else 0 for v in sampled]

def color_moments(b):
    r_b = b[0::3] or b; g_b = b[1::3] or b; bl_b = b[2::3] or b
    def moments(ch):
        if not ch: return [0,0,0]
        m = sum(ch)/len(ch); v = math.sqrt(sum((x-m)**2 for x in ch)/max(len(ch),1))
        return [m/255, v/255, 0]
    return moments(r_b)+moments(g_b)+moments(bl_b)

def image_similarity(b1, b2):
    exact = hashlib.sha256(b1).hexdigest() == hashlib.sha256(b2).hexdigest()
    if exact:
        return {'exact_match':True,'histogram_sim':100,'dct_sim':100,
                'color_moment_sim':100,'size_sim':100,'overall_score':100.0}
    h1,h2 = byte_histogram(b1), byte_histogram(b2)
    hist_s = max(cosine(h1,h2),0)
    d1,d2 = dct_hash_approx(b1), dct_hash_approx(b2)
    dct_s = sum(1 for a,b in zip(d1,d2) if a==b)/len(d1)
    cm1,cm2 = color_moments(b1), color_moments(b2)
    cm_s = max(cosine(cm1,cm2),0)
    sz_s = 1-abs(len(b1)-len(b2))/max(len(b1),len(b2),1)
    overall = hist_s*0.40+dct_s*0.30+cm_s*0.20+sz_s*0.10
    return {'exact_match':False,'histogram_sim':round(hist_s*100,1),
            'dct_sim':round(dct_s*100,1),'color_moment_sim':round(cm_s*100,1),
            'size_sim':round(sz_s*100,1),'overall_score':round(min(overall*100,100),1)}

# ══════════════════════════════════════════════════════════════════
#  ROUTES
# ══════════════════════════════════════════════════════════════════

@app.route('/api/health')
def health():
    return jsonify({'status':'ok'})

@app.route('/api/detect/text', methods=['POST'])
def detect_text():
    d = request.get_json()
    t1,t2 = d.get('text1','').strip(), d.get('text2','').strip()
    if len(t1)<20 or len(t2)<20:
        return jsonify({'error':'Each text must be at least 20 characters'}), 400
    vecs,_ = tfidf_vectors([t1,t2])
    tfidf_s = cosine(vecs[0],vecs[1]) if vecs[0] else 0
    jacc_s  = jaccard(t1,t2); ngram_s=ngram_sim(t1,t2)
    diff_s  = difflib_sim(t1,t2); fp_s=fingerprint_sim(t1,t2)
    sent_s  = sentence_overlap(t1,t2); style_s=style_sim(t1,t2)
    ws=[0.25,0.15,0.20,0.15,0.10,0.10,0.05]
    ss=[tfidf_s,jacc_s,ngram_s,diff_s,fp_s,sent_s,style_s]
    overall = sum(w*s for w,s in zip(ws,ss))
    pct = round(min(overall*100,100),1)
    v,sev = verdict(pct)
    return jsonify({
        'overall_score':pct,'verdict':v,'severity':sev,
        'metrics':{
            'TF-IDF Cosine':round(tfidf_s*100,1),
            'Jaccard Index':round(jacc_s*100,1),
            'N-Gram (4)':round(ngram_s*100,1),
            'Sequence Matcher':round(diff_s*100,1),
            'Fingerprint':round(fp_s*100,1),
            'Sentence Overlap':round(sent_s*100,1),
            'Style Similarity':round(style_s*100,1),
        },
        'matching_phrases':matching_phrases(t1,t2),
        'sentence_analysis':highlight_sentences(t1,t2),
        'text_stats':{
            'doc1':{'words':len(tokenize(t1)),'sentences':len(sentences(t1)),
                    'flesch':flesch_score(t1),'top_words':top_words(t1,8)},
            'doc2':{'words':len(tokenize(t2)),'sentences':len(sentences(t2)),
                    'flesch':flesch_score(t2),'top_words':top_words(t2,8)},
        }
    })

@app.route('/api/detect/image', methods=['POST'])
def detect_image():
    d = request.get_json()
    try:
        b1=decode_b64(d.get('image1','')); b2=decode_b64(d.get('image2',''))
    except: return jsonify({'error':'Invalid image data'}),400
    if not b1 or not b2: return jsonify({'error':'Both images required'}),400
    res = image_similarity(b1,b2)
    v,sev = verdict(res['overall_score'])
    return jsonify({**res,'verdict':v,'severity':sev,
                    'file_sizes':{'image1_kb':round(len(b1)/1024,1),
                                  'image2_kb':round(len(b2)/1024,1)}})

@app.route('/api/detect/multi-text', methods=['POST'])
def detect_multi():
    d = request.get_json()
    src = d.get('source','').strip(); docs = d.get('documents',[])
    if not src or not docs: return jsonify({'error':'Source and documents required'}),400
    all_texts=[src]+[doc.get('text','') for doc in docs]
    vecs,_ = tfidf_vectors(all_texts)
    results=[]
    for i,doc in enumerate(docs):
        text=doc.get('text','').strip()
        if not text: continue
        tfidf_s=cosine(vecs[0],vecs[i+1]); jacc_s=jaccard(src,text)
        ngram_s=ngram_sim(src,text); fp_s=fingerprint_sim(src,text)
        overall=tfidf_s*0.35+jacc_s*0.25+ngram_s*0.25+fp_s*0.15
        score=round(min(overall*100,100),1); v,sev=verdict(score)
        results.append({'name':doc.get('name',f'Doc {i+1}'),'score':score,
                        'verdict':v,'severity':sev,
                        'breakdown':{'tfidf':round(tfidf_s*100,1),'jaccard':round(jacc_s*100,1),
                                     'ngram':round(ngram_s*100,1),'fingerprint':round(fp_s*100,1)}})
    results.sort(key=lambda x:-x['score'])
    return jsonify({'results':results,'total':len(results),
                    'highest':results[0]['score'] if results else 0})

@app.route('/api/analyze/stats', methods=['POST'])
def analyze_stats():
    d=request.get_json(); text=d.get('text','').strip()
    if not text: return jsonify({'error':'Text required'}),400
    toks=tokenize(text); sents=sentences(text); unique=set(toks)
    return jsonify({
        'words':len(toks),'unique_words':len(unique),'sentences':len(sents),
        'characters':len(text),
        'avg_word_length':round(sum(len(w) for w in toks)/max(len(toks),1),2),
        'avg_sentence_length':round(len(toks)/max(len(sents),1),2),
        'vocab_richness':round(len(unique)/max(len(toks),1)*100,1),
        'flesch_score':flesch_score(text),'top_words':top_words(text,15),
    })

if __name__=='__main__':
    app.run(debug=True, port=5000)
