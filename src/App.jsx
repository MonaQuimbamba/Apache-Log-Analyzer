import { useState } from 'react';
import DropZone from './components/DropZone';
import Dashboard from './components/Dashboard';
import { parseCSV, normalize } from './utils/parser';
import './App.css';

export default function App() {
  const [rows, setRows] = useState(null);
  const [fileName, setFileName] = useState('');

  function handleFile(text, name) {
    const raw = parseCSV(text);
    setRows(normalize(raw));
    setFileName(name);
  }

  function reset() {
    setRows(null);
    setFileName('');
  }

  return (
    <div className="app">
      {!rows ? (
        <DropZone onFile={handleFile} />
      ) : (
        <Dashboard rows={rows} fileName={fileName} onReset={reset} />
      )}
    </div>
  );
}
