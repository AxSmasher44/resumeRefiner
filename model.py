import os
import sys
from pathlib import Path
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_ollama import ChatOllama
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough
from langchain_huggingface import HuggingFaceEmbeddings


def get_model_output(jd_name : str, resume_name : str):

    BASE_DIR = Path(__file__).resolve().parent
    DATA_DIR = BASE_DIR / "webApp" / "server" / "uploads"
    print("--- 1. Loading PDF ---")
    try:
        loader = PyPDFLoader(DATA_DIR / jd_name)
        pages = loader.load()
    except Exception as e:
        print(f"Error loading PDF: {e}")
        return(f"Error loading PDF: {e}")

    print("--- 2. Splitting Text ---")
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    splits = text_splitter.split_documents(pages)

    print("--- 3. Embedding & Vector Store ---")
    # Using the specific 'models/embedding-001' which is more stable
    embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-mpnet-base-v2")

    vectorstore = Chroma.from_documents(
        documents=splits,
        embedding=embeddings 
    )
    retriever = vectorstore.as_retriever()

    print("--- 4. Setting up LLM & Chain ---")
    llm = ChatOllama(
        model="llama3.2",
        temperature=0
    )

    # Define the Prompt
    template = """You are a helpful assistant. Use the following pieces of context to answer the question at the end.
    If you don't know the answer, just say that you don't know, don't try to make up an answer.

    Context:
    {context}

    Question: {question}

    Answer:"""
    prompt = ChatPromptTemplate.from_template(template)

    # Helper function to format retrieved docs
    def format_docs(docs):
        return "\n\n".join(doc.page_content for doc in docs)

    # --- THE NEW LCEL LOGIC ---
    # This replaces 'create_retrieval_chain'
    rag_chain = (
        {"context": retriever | format_docs, "question": RunnablePassthrough()}
        | prompt
        | llm
        | StrOutputParser()
    )

    try:
        loader = PyPDFLoader(DATA_DIR / resume_name)
        pages = loader.load()
    except Exception as e:
        print(f"Error loading PDF: {e}")
        return(f"Error loading PDF: {e}")

    full_text_string = "\n\n".join([page.page_content for page in pages])

    print("--- 5. Running Query ---")
    try:
        # Note: We just pass the string directly now, not a dict with "input"
        response = rag_chain.invoke(f"Following is the resume of a candidate: {full_text_string} \n Give a final score in terms of percentage for the relevance of the candidate to the job description. Give exact keywords that the candidate should include in their resume. Clearly give the updated sentences that the candidate can directly include in their resume. Use the format, Current: (current sentence)\n\nUpdated: (Updated sentence), for highlighting the changes.")

        #For the changes, don't include skills outside the candidate's skills in their resume, just change the sentence structure and use alternative wording so the resume matches the job description.

        print("\nResponse:")
        print(response)
        return response
    except Exception as e:
        print(f"\nError during generation: {e}")
        return f"\nError during generation: {e}"