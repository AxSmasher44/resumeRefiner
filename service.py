from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from model import get_model_output
import uvicorn

#RUNS ON PORT: 8000 (default)
app = FastAPI()


#The FastAPI will receive a request from the express server to process the uploaded resume and jd and give the RAG output
#This file will receive the request, call the main.py file on the uploaded pdfs, receive the LLM output and relay it back to the express server

# Add CORS middleware to allow Express to call this service
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get('/process')
async def process_data(jd_name: str, resume_name: str):
    try:
        print(f"Processing - JD: {jd_name}, Resume: {resume_name}")
        output = get_model_output(jd_name, resume_name)
        return output
    except Exception as e:
        print(f"Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    # Run on port 8000 by default
    uvicorn.run(app, host="127.0.0.1", port=8000)