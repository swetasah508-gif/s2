'use client';

import { useState, useEffect } from 'react';

interface Task {
  text: string;
  completed: boolean;
  priority: 'High' | 'Medium' | 'Low';
  category: string;
  dueDate?: string;
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState('');
  const [dueDateInput, setDueDateInput] = useState('');
  const [activeTab, setActiveTab] = useState<string>('All');
  const [aiSuggestions, setAiSuggestions] = useState<Omit<Task, 'completed'>[]>([]);
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [timeString, setTimeString] = useState('');

  // ⏱️ Clock
  useEffect(() => {
    const updateClock = () => {
      setTimeString(new Date().toLocaleString());
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // 💾 Local Storage
  useEffect(() => {
    const saved = localStorage.getItem('my_ai_tasks_v4');
    if (saved) setTasks(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('my_ai_tasks_v4', JSON.stringify(tasks));
  }, [tasks]);

  // 🎙️ Voice Input setup
  const startVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech Recognition is not supported in this browser. Try Chrome!');
      return;
    }
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
    };

    recognition.start();
  };

  const addTask = (
    text: string,
    priority: 'High' | 'Medium' | 'Low' = 'Medium',
    category: string = 'General',
    dueDate: string = ''
  ) => {
    if (!text.trim()) return;
    setTasks((prev) => [...prev, { text, completed: false, priority, category, dueDate }]);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addTask(input, 'Medium', 'General', dueDateInput);
    setInput('');
    setDueDateInput('');
  };

  const toggleTask = (index: number) => {
    const newTasks = [...tasks];
    newTasks[index].completed = !newTasks[index].completed;
    setTasks(newTasks);
  };

  const deleteTask = (index: number) => {
    setTasks(tasks.filter((_, i) => i !== index));
  };

  const clearAll = () => setTasks([]);

  // 🤖 AI Task Generation
  const handleAiAssist = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setAiSuggestions([]);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: input }),
      });
      const data = await res.json();
      if (data.result) {
        const cleanedJson = data.result.replace(/```json|```/g, '').trim();
        const parsed: Omit<Task, 'completed'>[] = JSON.parse(cleanedJson);
        setAiSuggestions(parsed);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const addAiTask = (item: Omit<Task, 'completed'>) => {
    addTask(item.text, item.priority, item.category, dueDateInput);
    setAiSuggestions((prev) => prev.filter((s) => s.text !== item.text));
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'Medium':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'Low':
        return 'bg-blue-500/20 text-blue-400 border-blue-300';
      default:
        return 'bg-slate-700 text-slate-300';
    }
  };

  // 📊 Progress Bar Math
  const completedCount = tasks.filter((t) => t.completed).length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  // 🏷️ Filtering Tasks
  const filteredTasks = tasks.filter((task) => {
    if (activeTab === 'All') return true;
    return task.category.toLowerCase() === activeTab.toLowerCase();
  });

  return (
    <main className="min-h-screen bg-[#0d131f] text-white flex flex-col items-center justify-start p-6 font-sans">
      <div className="w-full max-w-xl space-y-6">
        <h1 className="text-4xl font-extrabold text-center tracking-wide">AI To-Do List</h1>

        {/* ⏱️ Clock */}
        <div className="text-center text-sm font-semibold text-slate-400">
          {timeString || 'Loading clock...'}
        </div>

        {/* 📊 Visual Progress Bar */}
        {tasks.length > 0 && (
          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-300">
              <span>Progress</span>
              <span>{completedCount} of {tasks.length} tasks ({progressPercent}%)</span>
            </div>
            <div className="w-full bg-slate-700 h-3 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* 📝 Input Form + Voice + Due Date */}
        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type or speak a task..."
              className="flex-1 px-4 py-2.5 rounded-lg bg-slate-800 border border-slate-700 focus:outline-none text-white placeholder-slate-500 shadow"
            />

            {/* 🎙️ Voice Button */}
            <button
              type="button"
              onClick={startVoiceInput}
              className={`px-3 py-2.5 rounded-lg text-sm transition ${
                isListening ? 'bg-red-600 animate-pulse' : 'bg-slate-700 hover:bg-slate-600'
              }`}
              title="Speak Task"
            >
              🎤
            </button>

            <button
              type="submit"
              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg font-medium transition text-sm"
            >
              Add
            </button>
            <button
              type="button"
              onClick={handleAiAssist}
              disabled={loading}
              className="px-4 py-2.5 bg-pink-600 hover:bg-pink-500 rounded-lg font-medium disabled:opacity-50 transition text-sm"
            >
              {loading ? '...' : 'AI Assist'}
            </button>
          </div>

          {/* 📅 Date Picker Input */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Due Date:</span>
            <input
              type="date"
              value={dueDateInput}
              onChange={(e) => setDueDateInput(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-300 focus:outline-none"
            />
          </div>
        </form>

        {/* 🏷️ Category Filter Tabs */}
        <div className="flex gap-2 border-b border-slate-700 pb-2 text-xs font-semibold overflow-x-auto">
          {['All', 'Work', 'Personal', 'Study', 'General'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === tab ? 'bg-purple-600 text-white' : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* 🤖 AI Suggested Tasks */}
        {aiSuggestions.length > 0 && (
          <div className="p-4 bg-slate-800 border border-pink-500/30 rounded-xl space-y-2">
            <h3 className="font-semibold text-pink-400 text-sm">AI Suggestions:</h3>
            {aiSuggestions.map((suggestion, index) => (
              <div
                key={index}
                className="flex items-center justify-between text-sm bg-slate-700/60 p-3 rounded-lg gap-2"
              >
                <div className="flex flex-col">
                  <span className="text-slate-200 font-medium">{suggestion.text}</span>
                  <div className="flex gap-1.5 mt-1">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${getPriorityBadge(
                        suggestion.priority
                      )}`}
                    >
                      {suggestion.priority}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-600 text-slate-200">
                      {suggestion.category}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => addAiTask(suggestion)}
                  className="px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-xs rounded-lg font-bold transition shrink-0"
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        )}

        {/* 📋 Task List */}
        <ul className="space-y-3">
          {filteredTasks.map((task, index) => (
            <li
              key={index}
              className="flex items-center justify-between p-3.5 bg-slate-800 rounded-xl border border-slate-700 shadow"
            >
              <div className="flex flex-col text-left">
                <span
                  className={`font-medium ${
                    task.completed ? 'line-through text-slate-500' : 'text-slate-100'
                  }`}
                >
                  {task.text}
                </span>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span
                    className={`text-[9px] px-2 py-0.2 rounded-full font-bold border ${getPriorityBadge(
                      task.priority
                    )}`}
                  >
                    {task.priority}
                  </span>
                  <span className="text-[9px] px-2 py-0.2 rounded-full font-bold bg-slate-700 text-slate-300">
                    {task.category}
                  </span>
                  {task.dueDate && (
                    <span className="text-[9px] px-2 py-0.2 rounded-full font-bold bg-purple-900/50 text-purple-300 border border-purple-500/30">
                      📅 {task.dueDate}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleTask(index)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${
                    task.completed
                      ? 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {task.completed ? 'Undo' : 'Complete'}
                </button>
                <button
                  onClick={() => deleteTask(index)}
                  className="text-xs px-3 py-1.5 bg-red-600 hover:bg-red-500 rounded-lg font-medium transition text-white"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>

        {/* Clear All Button */}
        {tasks.length > 0 && (
          <div className="pt-2 text-center">
            <button
              onClick={clearAll}
              className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white font-medium rounded-lg shadow text-sm transition"
            >
              Clear All
            </button>
          </div>
        )}
      </div>
    </main>
  );
}