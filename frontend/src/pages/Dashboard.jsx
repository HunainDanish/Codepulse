import { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const Dashboard = () => {
  const [snippets, setSnippets] = useState([]);
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [showModal, setShowModal] = useState(false);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    fetchSnippets();
  }, []);

  const fetchSnippets = async () => {
    try {
      const res = await api.get('/snippets');
      setSnippets(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSnippet = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/snippets', {
        title,
        language,
        code: '// Write your code here...',
        tags: []
      });
      navigate(`/snippet/${res.data._id}`);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded shadow transition-transform transform hover:scale-105"
        >
          + New Snippet
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {snippets.map(snippet => (
          <Link key={snippet._id} to={`/snippet/${snippet._id}`} className="block group">
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 shadow-md hover:border-blue-500 hover:shadow-blue-500/20 transition-all duration-300">
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-400">{snippet.title}</h3>
              <div className="flex justify-between items-center text-sm text-gray-400">
                <span className="bg-gray-900 px-2 py-1 rounded border border-gray-700 uppercase text-xs">{snippet.language}</span>
                <span>By {snippet.author?.username}</span>
              </div>
              <div className="mt-4 text-xs text-gray-500">
                Version: {snippet.version} | Last updated: {new Date(snippet.updatedAt).toLocaleDateString()}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-gray-800 p-8 rounded-xl shadow-2xl border border-gray-700 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4 text-white">Create New Snippet</h2>
            <form onSubmit={handleCreateSnippet}>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2 text-gray-300">Title</label>
                <input
                  type="text"
                  className="w-full bg-gray-900 border border-gray-600 rounded px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2 text-gray-300">Language</label>
                <select
                  className="w-full bg-gray-900 border border-gray-600 rounded px-4 py-2 text-white focus:outline-none focus:border-blue-500"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                  <option value="cpp">C++</option>
                  <option value="java">Java</option>
                </select>
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
