// server.js - Para Glitch o cualquier hosting Node.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

// Configuración
const MAX_DOWNLOADS = 50; // Cambia este número
const DATA_FILE = 'downloads.json';

// Función para leer/escribir el contador
function getDownloadCount() {
  if (fs.existsSync(DATA_FILE)) {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  }
  return { count: 0, filename: null };
}

function saveDownloadCount(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data));
}

// Página principal
app.get('/', (req, res) => {
  const data = getDownloadCount();
  res.send(`
    <h2>Servidor de Audio</h2>
    <p>Descargas restantes: ${MAX_DOWNLOADS - data.count}</p>
    ${data.filename ? `
      <a href="/download" style="
        background: #007bff; 
        color: white; 
        padding: 10px 20px; 
        text-decoration: none; 
        border-radius: 5px;
      ">Descargar Audio</a>
    ` : '<p>No hay audio disponible</p>'}
    
    <hr>
    <form action="/upload" method="post" enctype="multipart/form-data">
      <h3>Subir nuevo audio:</h3>
      <input type="file" name="audio" accept="audio/*" required>
      <button type="submit">Subir</button>
    </form>
  `);
});

// Ruta para descargar
app.get('/download', (req, res) => {
  const data = getDownloadCount();
  
  if (data.count >= MAX_DOWNLOADS) {
    return res.send('<h2>Límite de descargas alcanzado</h2><a href="/">Volver</a>');
  }
  
  if (!data.filename || !fs.existsSync(`uploads/${data.filename}`)) {
    return res.send('<h2>Audio no encontrado</h2><a href="/">Volver</a>');
  }
  
  // Incrementar contador
  data.count++;
  saveDownloadCount(data);
  
  // Si alcanzó el límite, eliminar el archivo
  if (data.count >= MAX_DOWNLOADS) {
    fs.unlinkSync(`uploads/${data.filename}`);
    data.filename = null;
    saveDownloadCount(data);
  }
  
  // Descargar archivo
  res.download(`uploads/${data.filename}`, (err) => {
    if (err) console.log('Error en descarga:', err);
  });
});

// Subir archivo (simple)
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

app.post('/upload', upload.single('audio'), (req, res) => {
  if (!req.file) {
    return res.send('Error al subir archivo. <a href="/">Volver</a>');
  }
  
  // Resetear contador con nuevo archivo
  const data = {
    count: 0,
    filename: req.file.filename
  };
  saveDownloadCount(data);
  
  res.redirect('/');
});

// Crear carpeta uploads si no existe
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});
