import SymptomTracker from '@/components/symptom-tracker';

export default function Home() {
  return (
    <main className="container mx-auto p-4 md:p-8">
      <div className="flex flex-col items-center text-center mb-8">
        <h1 className="text-4xl md:text-5xl font-bold font-headline tracking-tight">Symptom Tracker</h1>
        <p className="mt-2 text-lg text-muted-foreground">Log your daily symptoms and track your health over time.</p>
      </div>
      <SymptomTracker />
    </main>
  );
}
