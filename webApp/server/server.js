const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');

const app = express();
const PORT = 5001;


app.use(cors());

app.use(express.json());

app.get('/api/test', (req, res) => {
    res.json({message: "connection successful to express!"})
})

// 1. Ensure 'uploads' directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// 2. Configure Storage (Where to save files)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        // Prefix with timestamp to avoid name collisions
        cb(null, Date.now() + '-' + file.originalname);
    }
});

// 3. File Filter (Reject non-PDFs)
const fileFilter = (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error('Only PDF files are allowed!'), false);
    }
};

const upload = multer({ storage: storage, fileFilter: fileFilter });

// 4. Define the Fields we expect
// We expect one file in the field 'resume' and one in 'jd'
const uploadFields = upload.fields([
    { name: 'resume', maxCount: 1 },
    { name: 'jd', maxCount: 1 }
]);

// Store the uploaded filenames temporarily
let latestFiles = {
    resume: null,
    jd: null
};

// 5. The Route
app.post('/api/upload', (req, res) => {
    uploadFields(req, res, (err) => {
        // Handle Multer errors
        if (err) {
            return res.status(500).json({ message: err.message });
        }

        // Validate that BOTH files are present
        if (!req.files || !req.files['resume'] || !req.files['jd']) {
            return res.status(400).json({ message: 'Both Resume and Job Description are required.' });
        }

        const resumeFile = req.files['resume'][0];
        const jdFile = req.files['jd'][0];

        // Store the filenames
        latestFiles.resume = resumeFile.filename;
        latestFiles.jd = jdFile.filename;

        console.log('--- Dual Upload Success ---');
        console.log('Resume:', resumeFile.filename);
        console.log('JD:', jdFile.filename);

        res.json({
            message: 'Both files uploaded successfully!',
            files: {
                resume: resumeFile.filename,
                jd: jdFile.filename
            }
        });
    });
});

app.delete('/api/files/:filename', (req, res) => {
    console.log("\n--- DELETE REQUEST START ---");
    const filename = decodeURIComponent(req.params.filename);

    const safeFileName = path.basename(filename);
    const filepath = path.join(uploadDir, safeFileName);

    
   

    if(!fs.existsSync(filepath)){
        return res.status(404).json({message: 'File not found'});
    }

    fs.unlink(filepath, (err) => {
       if(err) { 
            console.error(err);
            return res.status(500).json({message: 'Could not delete file'})
        };
        console.log('Deleted: ${safeFileName}');
        res.json({message: 'File deleted successfully'});
    })

});

app.get('/api/generate', async (req, res) => {
    try {
        console.log("Generate request received....");

        const resume = latestFiles.resume;
        const jd = latestFiles.jd;

        if (!resume || !jd) {
            return res.status(400).json({ 
                error: 'Missing file names. Upload files first or provide filenames in request body.',
                received: { resume, jd }
            });
        }
        
        console.log(`Processing - JD: ${jd}, Resume: ${resume}`);

        const response = await axios.get('http://127.0.0.1:8000/process', {
            params: { jd_name: jd,
                resume_name: resume
             }
        
        });

        let cleanData = response.data;

        // Check if model_output exists and is a string
        if (cleanData.model_output && typeof cleanData.model_output === 'string') {
            // THE FIX: Replace literal "\\n" (backslash+n) with real newlines
            cleanData.model_output = cleanData.model_output
                .replace(/\\n/g, '\n')  // Fix newlines
                .replace(/^"|"$/g, ''); // Optional: Remove accidental surrounding quotes
        }
        console.log("python response: ", cleanData);
        res.json(cleanData);
    } catch (error) {
        console.error("Error calling Python service:", error);
        res.status(500).json({ error: 'Failed to process' });
    }
});


app.listen(PORT, () => {
    console.log(`Backend Server running on http://localhost:${PORT}`);
});