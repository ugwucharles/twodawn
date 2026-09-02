import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Activity, Clock, Shield, Sparkles } from 'lucide-react';

function AdminActivity() {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivity();
  }, []);

  const fetchActivity = async () => {
    try {
      const response = await api.get('/ucc/activity');
      setActivity(response.data.activity || []);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load activity', err);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-80 space-y-4">
        <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-zinc-500 tracking-widest uppercase">Connecting to Event Bus...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase mb-2">
            <Activity className="w-3 h-3 text-emerald-400" />
            <span>// LIVE AUDIT TRAIL</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            System Event Log
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-1">
            Real-time audit log of admin actions, promoter logins, and critical mutations
          </p>
        </div>
      </div>

      <div className="bg-zinc-950/80 backdrop-blur-xl border border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-800/80">
          <h2 className="text-base font-bold text-white font-mono uppercase tracking-wider">
            Audit Stream ({activity.length})
          </h2>
        </div>

        <div className="space-y-3">
          {activity.length > 0 ? (
            activity.map((item, index) => (
              <div 
                key={index} 
                className="flex items-start space-x-3.5 p-4 sm:p-5 bg-black/60 border border-zinc-800/90 rounded-2xl hover:border-purple-500/40 transition-all group"
              >
                <div className="w-2.5 h-2.5 mt-1.5 rounded-full bg-purple-400 shadow-md shadow-purple-500/50 shrink-0"></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                    {item.action}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="text-xs text-zinc-500 font-mono">
                      {new Date(item.created_at).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </span>
                    {item.entity_type && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-purple-950/50 text-purple-300 border border-purple-800/40">
                        {item.entity_type} #{item.entity_id}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-16">
              <Activity className="w-12 h-12 mx-auto text-zinc-600 mb-3" />
              <p className="text-zinc-500 font-mono text-xs">No audit events recorded yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminActivity;

