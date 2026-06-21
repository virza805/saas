interface PlaceholderViewProps {
  title: string;
  phase?: string;
}

export default function PlaceholderView({ title, phase = 'Coming in a later phase' }: PlaceholderViewProps) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl lg:text-3xl font-bold text-gray-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
        {title}
      </h1>
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-black/5 text-center">
        <p className="text-gray-500 text-sm">{phase}</p>
      </div>
    </div>
  );
}
