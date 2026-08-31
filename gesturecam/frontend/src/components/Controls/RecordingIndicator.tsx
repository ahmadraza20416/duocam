/**
 * RecordingIndicator — pulsing red dot shown during video recording.
 */
export default function RecordingIndicator() {
  return (
    <div className="absolute top-6 left-6 flex items-center gap-2 glass px-3 py-1.5 z-20">
      <div className="w-3 h-3 bg-danger rounded-full animate-pulse-red" />
      <span className="text-sm font-semibold text-danger">REC</span>
    </div>
  );
}
