import React from 'react';
import { motion } from 'framer-motion';
import { X, Play, Download, Trash2 } from 'lucide-react';

export const Gallery = ({ items, onClose, onDelete }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 100 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 100 }}
      className="absolute inset-x-0 bottom-0 top-20 glass z-[200] p-8 overflow-y-auto"
    >
      <div className="flex justify-between items-center mb-12">
        <h2 className="text-4xl font-bold tracking-tighter italic">GALLERY</h2>
        <button onClick={onClose} className="p-4 rounded-full bg-white/10 hover:bg-white/20">
          <X size={24} />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
        {items.map((item, idx) => (
          <motion.div 
            key={idx}
            whileHover={{ scale: 1.05 }}
            className="group relative aspect-[3/4] glass rounded-2xl overflow-hidden cursor-pointer"
          >
            <img src={item.url} className="w-full h-full object-cover" alt="Capture" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
              <button className="p-3 bg-white/20 rounded-full hover:bg-brand">
                <Download size={18} />
              </button>
              <button onClick={() => onDelete(idx)} className="p-3 bg-white/20 rounded-full hover:bg-red-500">
                <Trash2 size={18} />
              </button>
            </div>
            {item.type === 'video' && (
              <div className="absolute top-4 right-4 text-accent">
                <Play size={16} />
              </div>
            )}
          </motion.div>
        ))}
        {items.length === 0 && (
          <div className="col-span-full py-32 text-center text-white/20 font-mono tracking-widest text-sm uppercase">
            No media captured yet
          </div>
        )}
      </div>
    </motion.div>
  );
};
