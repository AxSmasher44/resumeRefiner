import React, { useState, useEffect, useRef } from 'react';
import { 
  Upload, 
  FileText, 
  Check, 
  Trash2, 
  Clock, 
  Settings,
  AlertCircle,
  File,
  Briefcase,
  User,
  Info
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';

import axios from 'axios';

const App = () => {
  const [activeZone, setActiveZone] = useState(null); // 'jd' or 'resume'
  const [files, setFiles] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedOutput, setGeneratedOutput] = useState('');
  
  const jdInputRef = useRef(null);
  const resumeInputRef = useRef(null);

  const hasResume = files.some(f => f.category === 'Resume');
  const hasJD = files.some(f => f.category === 'Job Description');
  
  const resumeFile = files.find(f => f.category === 'Resume');
  const jdFile = files.find(f => f.category === 'Job Description');
  
  const canGenerate = resumeFile?.status === 'completed' && jdFile?.status === 'completed' && 
                      resumeFile?.serverName && jdFile?.serverName;

  useEffect(()=>{
    axios.get('http://localhost:5001/api/test')
    .then((response) => {
      console.log(response.data.message);
    })
    .catch((error) => {
      console.log("Error linking to backend: ", error);
    })

  }, []);

  useEffect(() => {
    const resume = files.find(f => f.category === 'Resume');
    const jd = files.find(f => f.category === 'Job Description');

    // Check if both exist and are in 'pending' state (to avoid re-uploading)
    if (resume && jd && resume.status === 'pending' && jd.status === 'pending') {
      uploadBothFiles(resume, jd);
    }
  }, [files]);

const uploadBothFiles = async (resumeObj, jdObj) => {
    // Set status to uploading for UI feedback
    setFiles(prev => prev.map(f => ({ ...f, status: 'uploading' })));

    const formData = new FormData();
    // Key names must match what Multer expects in the backend
    formData.append('resume', resumeObj.file);
    formData.append('jd', jdObj.file);

    try {
      const response = await axios.post('http://localhost:5001/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          // Update progress for BOTH files simultaneously
          setFiles(prev => prev.map(f => ({ ...f, progress: percentCompleted })));
        }
      });

      // Success: Mark both as completed
      setFiles(prev => prev.map(f => ({ ...f, status: 'completed', progress: 100 })));

      const {resume: resumeServerName, jd: jdServerName} = response.data.files;

      setFiles(prev => prev.map(f => {
        if(f.id === resumeObj.id){
          return { ...f, status: 'completed', progress: 100, serverName:resumeServerName };
        }
        if (f.id === jdObj.id) {
          return { ...f, status: 'completed', progress: 100, serverName: jdServerName };
        }
        return f;
      }));

    } catch (error) {
      console.error("Upload failed", error);
      // Error: Mark both as error
      setFiles(prev => prev.map(f => ({ ...f, status: 'error', progress: 0 })));
    }
  };

  // --- UPDATED: Handle Files ---
const handleFiles = (newFiles, category) => {
    const filesArray = Array.from(newFiles);
    
    // Remove any existing file of this category (replace logic)
    // so we strictly have 1 JD and 1 Resume max
    const filteredPrev = files.filter(f => f.category !== category);

    const newFileObjects = filesArray.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file: file,
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
      type: file.type.split('/')[1] || 'unknown',
      category: category, 
      status: 'pending', // <--- CHANGED: Wait for the partner file
      progress: 0,
      timestamp: new Date().toLocaleDateString()
    }));

    setFiles([...filteredPrev, ...newFileObjects]);
  };

  const handleDrag = (e, zone) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setActiveZone(zone);
    } else if (e.type === "dragleave") {
      setActiveZone(null);
    }
  };

  const handleDrop = (e, category) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveZone(null);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files, category);
    }
  };

  const handleChange = (e, category) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files, category);
    }
  };


  const removeFile = async (id) => {
    // Find the file first
    const fileToRemove = files.find(f => f.id === id);
    if (!fileToRemove) return;

    // If it's only pending (not uploaded), just remove from UI
    if (fileToRemove.status !== 'completed' || !fileToRemove.serverName) {
      setFiles(prev => prev.filter(f => f.id !== id));
      return;
    }

    // If it is uploaded, delete from server first
    try {
      //await axios.delete(`http://localhost:5001/api/files/${fileToRemove.serverName}`);

      const safeName = encodeURIComponent(fileToRemove.serverName);
      await axios.delete(`http://localhost:5001/api/files/${safeName}`);
      
      // On success, remove from UI
      setFiles(prev => prev.filter(f => f.id !== id));
      console.log("Deleted from server:", fileToRemove.serverName);
      
    } catch (error) {
      console.error("Failed to delete from server:", error);
      alert("Failed to delete file from server.");
    }
  };

  const handleGenerate = async () => {
    if (!canGenerate) return;
    
    setIsGenerating(true);
    setGeneratedOutput(''); // Clear previous output
    
    try {
      const response = await axios.get('http://localhost:5001/api/generate', {
        params: {
          resumeServerName: resumeFile.serverName,
          jdServerName: jdFile.serverName
        }
      });
      
      console.log("Generate response:", response.data);
      
      // Store the generated output (adjust based on your backend response structure)
      // Assuming the backend returns { output: "generated text..." }
      setGeneratedOutput(response.data.output || JSON.stringify(response.data, null, 2));
      
    } catch (error) {
      console.error("Generation failed:", error);
      setGeneratedOutput("Error: Failed to generate output. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#1a1a1a] font-sans selection:bg-black selection:text-white flex">
      
      {/* Sidebar - Minimalist */}
      <aside className="w-64 fixed h-full bg-white border-r border-gray-100 hidden md:flex flex-col justify-between p-6 z-10">
        <div>
          <div className="flex items-center gap-3 mb-10">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white font-bold text-sm">
              rR.
            </div>
            <span className="font-bold tracking-tight text-lg">resumeRefiner.</span>
          </div>

          <nav className="space-y-1">
            <NavItem icon={<Upload size={18} />} label="Upload" active />
          </nav>
        </div>

        <div>
          <button className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-black transition-colors w-full p-2">
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-6 md:p-12 max-w-5xl mx-auto w-full">
        {/* Header */}
        <header className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">Upload Documents</h1>
            <p className="text-gray-500">Please provide your job description and resume below.</p>
          </div>
        </header>

        {/* --- NEW: STATUS BANNER --- */}
        <div className="mb-8">
           {/* Case 1: Only Resume uploaded */}
           {hasResume && !hasJD && (
             <div className="bg-orange-50 border border-orange-100 text-orange-800 px-4 py-3 rounded-xl flex items-center gap-3 animate-fade-in">
               <Info size={20} className="text-orange-500" />
               <p className="font-medium text-sm">Almost there! Please upload the <span className="font-bold">Job Description</span> to start processing.</p>
             </div>
           )}

           {/* Case 2: Only JD uploaded */}
           {hasJD && !hasResume && (
             <div className="bg-orange-50 border border-orange-100 text-orange-800 px-4 py-3 rounded-xl flex items-center gap-3 animate-fade-in">
               <Info size={20} className="text-orange-500" />
               <p className="font-medium text-sm">Almost there! Please upload your <span className="font-bold">Resume</span> to start processing.</p>
             </div>
           )}

           {/* Case 3: Both uploaded (Success State) */}
           {hasJD && hasResume && (
             <div className="bg-green-50 border border-green-100 text-green-800 px-4 py-3 rounded-xl flex items-center gap-3 animate-fade-in">
               <Check size={20} className="text-green-600" />
               <p className="font-medium text-sm">Great! Both files received. Ready to process.</p>
             </div>
           )}
        </div>

        {/* Upload Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          
          {/* Zone 1: Job Description */}
          <UploadZone 
            title="Job Description"
            subtitle="Upload the JD (PDF, DOCX)"
            icon={<Briefcase size={24} />}
            isActive={activeZone === 'jd'}
            onDragEnter={(e) => handleDrag(e, 'jd')}
            onDragLeave={(e) => handleDrag(e, 'jd')}
            onDragOver={(e) => handleDrag(e, 'jd')}
            onDrop={(e) => handleDrop(e, 'Job Description')}
            onClick={() => jdInputRef.current.click()}
            inputRef={jdInputRef}
            onChange={(e) => handleChange(e, 'Job Description')}
          />

          {/* Zone 2: Resume */}
          <UploadZone 
            title="Resume / CV"
            subtitle="Upload your Resume (PDF only)"
            icon={<User size={24} />}
            isActive={activeZone === 'resume'}
            onDragEnter={(e) => handleDrag(e, 'resume')}
            onDragLeave={(e) => handleDrag(e, 'resume')}
            onDragOver={(e) => handleDrag(e, 'resume')}
            onDrop={(e) => handleDrop(e, 'Resume')}
            onClick={() => resumeInputRef.current.click()}
            inputRef={resumeInputRef}
            onChange={(e) => handleChange(e, 'Resume')}
          />

        </div>

        {/* Generate Button */}
        {canGenerate && (
          <div className="mb-8">
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className={`
                w-full py-4 px-6 rounded-xl font-bold text-base transition-all duration-300
                ${isGenerating 
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                  : 'bg-black text-white hover:bg-gray-800 hover:shadow-lg hover:shadow-black/20'
                }
              `}
            >
              {isGenerating ? 'Refining...' : 'Refine'}
            </button>
          </div>
        )}

        {/* Generated Output Section */}
        {generatedOutput && (
          <div className="mb-12">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold tracking-tight">Suggested Changes</h2>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(generatedOutput);
                  alert('Copied to clipboard!');
                }}
                className="text-sm text-gray-500 hover:text-black transition-colors flex items-center gap-2"
              >
                <FileText size={16} />
                Copy
              </button>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
              <ReactMarkdown
  components={{
    // We strictly destructure 'children' to satisfy the linter
    h1: ({node, children, ...props}) => (
      <h1 className="text-2xl font-bold text-black mb-4 mt-6" {...props}>
        {children}
      </h1>
    ),
    h2: ({node, children, ...props}) => (
      <h2 className="text-xl font-semibold text-black mb-3 mt-5" {...props}>
        {children}
      </h2>
    ),
    h3: ({node, children, ...props}) => (
      <h3 className="text-lg font-semibold text-black mb-2 mt-4" {...props}>
        {children}
      </h3>
    ),
    ul: ({node, children, ...props}) => (
      <ul className="list-disc pl-5 mb-4 space-y-1" {...props}>
        {children}
      </ul>
    ),
    ol: ({node, children, ...props}) => (
      <ol className="list-decimal pl-5 mb-4 space-y-1" {...props}>
        {children}
      </ol>
    ),
    li: ({node, children, ...props}) => (
      <li className="pl-1 marker:text-gray-400" {...props}>
        {children}
      </li>
    ),
    p: ({node, children, ...props}) => (
      <p className="mb-4 last:mb-0" {...props}>
        {children}
      </p>
    ),
    strong: ({node, children, ...props}) => (
      <strong className="font-bold text-black" {...props}>
        {children}
      </strong>
    ),
  }}
>
  {/* Remember to keep the replace fix for newlines */}
  {generatedOutput.replace(/\\n/g, '\n')}
</ReactMarkdown>
            </div>
          </div>
        )}

        {/* File List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Attached Files</h2>
            {files.length > 0 && (
               <button 
                 onClick={() => setFiles([])}
                 className="text-sm text-gray-500 hover:text-black transition-colors"
               >
                 Clear all
               </button>
            )}
          </div>

          {files.length === 0 ? (
            <div className="text-center py-12 border border-gray-100 rounded-xl bg-white">
              <div className="inline-block p-4 rounded-full bg-gray-50 mb-4">
                <File className="w-6 h-6 text-gray-300" />
              </div>
              <p className="text-gray-400">No documents uploaded yet</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {files.map((file) => (
                <div 
                  key={file.id} 
                  className="group bg-white border border-gray-100 p-4 rounded-xl flex items-center gap-4 hover:border-gray-300 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  {/* Icon based on file type */}
                  <div className="w-12 h-12 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
                    <FileIcon type={file.type} />
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                          file.category === 'Resume' 
                            ? 'bg-blue-50 text-blue-600 border-blue-100' 
                            : 'bg-purple-50 text-purple-600 border-purple-100'
                        }`}>
                          {file.category}
                        </span>
                        <h4 className="font-medium truncate pr-4">{file.name}</h4>
                      </div>
                      {file.status === 'uploading' && (
                        <span className="text-xs font-mono text-gray-400">{Math.round(file.progress)}%</span>
                      )}
                    </div>
                    
                    {file.status === 'uploading' ? (
                      <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden mt-2">
                        <div 
                          className="h-full bg-black rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${file.progress}%` }}
                        ></div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                        <span>{file.size}</span>
                        <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                        <span className="uppercase">{file.type}</span>
                        <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
                        <span>{file.timestamp}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {file.status === 'completed' ? (
                      <div className="w-8 h-8 flex items-center justify-center rounded-full bg-green-50 text-green-600">
                        <Check size={16} />
                      </div>
                    ) : file.status === 'error' ? (
                      <div className="w-8 h-8 flex items-center justify-center rounded-full bg-red-50 text-red-600">
                        <AlertCircle size={16} />
                      </div>
                    ) : null}
                    
                    <button 
                      onClick={() => removeFile(file.id)}
                      className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

// Helper Components

const UploadZone = ({ 
  title, 
  subtitle, 
  icon, 
  isActive, 
  onDragEnter, 
  onDragLeave, 
  onDragOver, 
  onDrop, 
  onClick, 
  inputRef, 
  onChange 
}) => (
  <div 
    className={`
      relative w-full h-64 rounded-2xl border-2 border-dashed transition-all duration-300 ease-in-out flex flex-col items-center justify-center text-center cursor-pointer
      ${isActive 
        ? 'border-black bg-gray-50 scale-[1.01]' 
        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/50'
      }
    `}
    onDragEnter={onDragEnter} 
    onDragLeave={onDragLeave} 
    onDragOver={onDragOver} 
    onDrop={onDrop}
    onClick={onClick}
  >
    <input 
      ref={inputRef}
      type="file" 
      className="hidden" 
      multiple 
      onChange={onChange} 
    />
    
    <div className="p-8 pointer-events-none">
      <div className={`w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 transition-transform duration-300 ${isActive ? 'scale-110' : ''}`}>
        <div className="text-gray-600">{icon}</div>
      </div>
      <h3 className="text-lg font-bold mb-1">{title}</h3>
      <p className="text-gray-400 text-sm max-w-xs mx-auto mb-4">
        {subtitle}
      </p>
      <span className="text-xs font-semibold bg-white border border-gray-200 px-3 py-1 rounded-full text-gray-500">
        Browse or Drop
      </span>
    </div>
  </div>
);

const NavItem = ({ icon, label, active }) => (
  <button 
    className={`
      w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
      ${active 
        ? 'bg-black text-white shadow-lg shadow-black/10' 
        : 'text-gray-500 hover:bg-gray-50 hover:text-black'
      }
    `}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const FileIcon = ({ type }) => {
  if (['jpg', 'png', 'jpeg', 'gif'].includes(type)) return <FileText size={20} className="text-purple-500" />;
  if (['pdf'].includes(type)) return <FileText size={20} className="text-red-500" />;
  return <FileText size={20} className="text-blue-500" />;
};

export default App;