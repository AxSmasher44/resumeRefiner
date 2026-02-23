# 🧠 AI-Powered Resume Refiner

A local-first, privacy-respecting **Retrieval-Augmented Generation (RAG)** system that helps candidates tailor their resumes to specific job descriptions with quantitative, actionable feedback.

Instead of vague advice like “add more impact,” this system computes **semantic relevance**, identifies skill gaps, and generates structured improvement suggestions using a deterministic prompt pipeline.

---

## 🚀 Overview

This project is a **full-stack RAG application** built with:

* ⚛ **React.js** frontend
* 🐍 **Flask** backend
* 🔗 **LangChain (LCEL)** orchestration
* 🧠 **Llama 3.2 (via Ollama)** for local inference
* 📚 **ChromaDB** vector store
* 🤗 **HuggingFace all-mpnet-base-v2 embeddings**

It enables:

* Resume vs Job Description semantic alignment
* Quantitative relevance scoring
* Skill gap detection
* Deterministic AI-generated feedback
* Fully local inference (no external LLM API calls)

---

## 🏗️ System Architecture

```text
            ┌────────────────────┐
            │     React Frontend │
            │  (Resume + JD UI)  │
            └──────────┬─────────┘
                       │ REST API
                       ▼
            ┌────────────────────┐
            │     Flask Backend  │
            │  Async Endpoints   │
            └──────────┬─────────┘
                       │
        ┌──────────────┴────────────────┐
        │        RAG Pipeline (LCEL)    │
        │                                │
        │  1. Embed documents            │
        │  2. Store/Retrieve via Chroma  │
        │  3. Llama 3.2 generation       │
        └──────────────┬────────────────┘
                       │
                       ▼
            Quantitative Score + Feedback
```

---

## ✨ Features

### 📊 1. Quantitative Relevance Score

* Semantic similarity-based alignment score
* Skill coverage breakdown
* Weighted scoring based on job importance

### 🔍 2. Skill Gap Analysis

* Identifies missing technical keywords
* Detects under-emphasized skills
* Suggests measurable bullet improvements

### 🧠 3. Deterministic Prompt Engineering

* Structured outputs
* Score parsing
* Reduced hallucination
* Repeatable outputs for identical inputs

### 🔐 4. Privacy-Focused Inference

* Llama 3.2 runs locally via Ollama
* No OpenAI or external LLM APIs
* Resume data never leaves your machine

### ⚡ 5. Asynchronous API Handling

* Non-blocking inference
* Responsive UI
* Scalable REST endpoints

---

## 🛠️ Tech Stack

| Layer             | Technology                      |
| ----------------- | ------------------------------- |
| Frontend          | React.js                        |
| Backend           | Flask                           |
| LLM Orchestration | LangChain (LCEL)                |
| Embeddings        | HuggingFace `all-mpnet-base-v2` |
| Vector Store      | ChromaDB                        |
| LLM               | Llama 3.2 (Ollama)              |
| API Layer         | REST                            |

---

## 🧩 RAG Pipeline Breakdown

### Step 1 — Document Processing

* Resume and job description chunked
* Embedded using `all-mpnet-base-v2`

### Step 2 — Vector Retrieval

* ChromaDB stores embeddings
* Top-k semantic retrieval

### Step 3 — Controlled Generation

* LCEL pipeline composes:

  * Retrieved context
  * Deterministic prompt template
  * Structured scoring schema
* Llama 3.2 generates:

  * Relevance score
  * Skill coverage analysis
  * Bullet improvement suggestions

---
