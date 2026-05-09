import { useState, useEffect, useContext, useRef } from 'react';
import { useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';

const SnippetView = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const socket = useContext(SocketContext);
  
  const [snippet, setSnippet] = useState(null);
  const [code, setCode] = useState('');
  const [activeUsers, setActiveUsers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [newReview, setNewReview] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  
  const codeRef = useRef(code);

  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  useEffect(() => {
    fetchSnippet();
    fetchReviews();
  }, [id]);

  useEffect(() => {
    if (socket && user && snippet) {
      socket.emit('join_room', { roomId: id, username: user.username });

      socket.on('user_joined', (data) => {
        // Simple active user tracking message
        console.log(data.message);
      });

      socket.on('user_left', (data) => {
        console.log(data.message);
      });

      return () => {
        socket.emit('leave_room', { roomId: id, username: user.username });
        socket.off('user_joined');
        socket.off('user_left');
      };
    }
  }, [socket, user, snippet, id]);

  const fetchSnippet = async () => {
    try {
      const res = await api.get(`/snippets/${id}`);
      setSnippet(res.data);
      setCode(res.data.code);
    } catch (err) {
      console.error(err);
      setError('Failed to load snippet');
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await api.get(`/reviews/${id}`);
      setReviews(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await api.put(`/snippets/${id}`, {
        code,
        version: snippet.version
      });
      setSnippet(res.data);
      alert('Saved successfully!');
    } catch (err) {
      if (err.response?.status === 409) {
        setError(err.response.data.message);
      } else {
        setError('Failed to save');
      }
    }
    setSaving(false);
  };

  const handleExport = () => {
    const extMap = { javascript: 'js', python: 'py', cpp: 'cpp', java: 'java' };
    const ext = extMap[snippet.language] || 'txt';
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${snippet.title.replace(/\s+/g, '_')}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!newReview.trim()) return;
    try {
      await api.post('/reviews', { snippetId: id, comment: newReview });
      setNewReview('');
      fetchReviews();
    } catch (err) {
      console.error(err);
    }
  };

  if (!snippet) return <div className="text-white">Loading...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex justify-between items-center shadow-md">
          <div>
            <h2 className="text-2xl font-bold text-white">{snippet.title}</h2>
            <p className="text-gray-400 text-sm">By {snippet.author?.username} | Version: {snippet.version}</p>
          </div>
          <div className="flex space-x-2">
            <button onClick={handleExport} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded transition-colors shadow">
              Export
            </button>
            <button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded transition-colors shadow">
              {saving ? 'Saving...' : 'Save Code'}
            </button>
          </div>
        </div>

        {error && <div className="bg-red-500/20 border border-red-500 text-red-300 p-4 rounded-xl animate-pulse">{error}</div>}

        <div className="h-[600px] border border-gray-700 rounded-xl overflow-hidden shadow-lg">
          <Editor
            height="100%"
            theme="vs-dark"
            language={snippet.language}
            value={code}
            onChange={(value) => setCode(value)}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              padding: { top: 16 }
            }}
          />
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-md">
          <h3 className="text-xl font-bold text-white mb-4 border-b border-gray-700 pb-2">Code Analysis</h3>
          {snippet.analysis ? (
            <ul className="space-y-3 text-gray-300">
              <li className="flex justify-between"><span>Loops Detected:</span> <span className="font-mono text-blue-400">{snippet.analysis.loopCount || 0}</span></li>
              <li className="flex justify-between"><span>Duplicate Lines:</span> <span className="font-mono text-orange-400">{snippet.analysis.duplicateLines || 0}</span></li>
              <li className="flex justify-between"><span>Comments Count:</span> <span className="font-mono text-green-400">{snippet.analysis.commentsCount || 0}</span></li>
              <li className="flex justify-between"><span>Long Functions:</span> <span className="font-mono text-red-400">{snippet.analysis.longFunctions ? 'Yes' : 'No'}</span></li>
            </ul>
          ) : (
            <p className="text-gray-500 italic">Save code to run analysis.</p>
          )}
        </div>

        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-md flex-grow flex flex-col h-[400px]">
          <h3 className="text-xl font-bold text-white mb-4 border-b border-gray-700 pb-2">Reviews & Comments</h3>
          <div className="flex-grow overflow-y-auto mb-4 space-y-4 pr-2">
            {reviews.map(rev => (
              <div key={rev._id} className="bg-gray-900 p-3 rounded border border-gray-700">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span className="font-bold text-blue-300">{rev.reviewer?.username}</span>
                  <span>{new Date(rev.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-gray-300">{rev.comment}</p>
              </div>
            ))}
            {reviews.length === 0 && <p className="text-gray-500 text-sm italic">No reviews yet. Be the first!</p>}
          </div>
          <form onSubmit={handleAddReview} className="mt-auto">
            <textarea
              className="w-full bg-gray-900 border border-gray-600 rounded p-2 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
              rows="2"
              placeholder="Add a review..."
              value={newReview}
              onChange={(e) => setNewReview(e.target.value)}
            ></textarea>
            <button type="submit" className="w-full mt-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-4 rounded text-sm transition-colors">
              Submit Review
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SnippetView;
