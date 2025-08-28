import React, { useState, useCallback } from 'react';
import { FileUpload } from './components/FileUpload';
import { ChartPanel } from './components/ChartPanel';
import { Loader } from './components/Loader';
import { ErrorMessage } from './components/ErrorMessage';
import { extractDataFromDocument } from './services/geminiService';
import { parseFileToText } from './utils/fileHelper';
import type { ChartDataResponse, MimeType } from './types';
import { Header } from './components/Header';
import { Welcome } from './components/Welcome';
import { SUPPORTED_FILE_TYPES } from './constants';

const App: React.FC = () => {
  const [chartData, setChartData] = useState<ChartDataResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileUpload = useCallback(async (file: File) => {
    if (!SUPPORTED_FILE_TYPES.includes(file.type as MimeType)) {
      setError(`Unsupported file type. Please upload one of: .pdf, .docx, .xlsx`);
      return;
    }

    setError(null);
    setChartData(null);
    setIsLoading(true);
    setFileName(file.name);

    try {
      const textContent = await parseFileToText(file);
      if (!textContent.trim()) {
        throw new Error("Could not extract any text from the document. It might be empty or a scanned image.");
      }
      const result = await extractDataFromDocument(textContent);
      
      if (!result || !result.chartData || result.chartData.length === 0 || !result.nameKey || !result.dataKeys || result.dataKeys.length === 0) {
        throw new Error("AI could not find any chartable data in the document. Please try a different file with clear tabular data.");
      }
      
      setChartData(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleReset = () => {
    setChartData(null);
    setError(null);
    setIsLoading(false);
    setFileName(null);
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800 font-sans flex flex-col">
      <Header />
      <main className="flex-grow flex flex-col items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-6xl mx-auto">
          {isLoading && <Loader fileName={fileName || 'your document'} />}
          {error && <ErrorMessage message={error} onClear={handleReset} />}
          
          {!isLoading && !error && !chartData && (
            <div className="text-center">
                <Welcome />
                <FileUpload onFileUpload={handleFileUpload} disabled={isLoading} />
            </div>
          )}
          
          {!isLoading && !error && chartData && (
            <ChartPanel data={chartData} fileName={fileName || ''} onReset={handleReset} />
          )}
        </div>
      </main>
      <footer className="text-center p-4 text-gray-500 text-sm">
        <p>Powered by Gemini AI. Visualizations by Recharts.</p>
      </footer>
    </div>
  );
};

export default App;