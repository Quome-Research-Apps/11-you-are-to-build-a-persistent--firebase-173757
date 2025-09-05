
'use client';

import {useState, useMemo, useEffect, type ChangeEvent, type FC, type FormEvent} from 'react';
import {Plus, Trash2, Bot, Loader2, Stethoscope, X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from '@/components/ui/card';
import {Input} from '@/components/ui/input';
import {Badge} from '@/components/ui/badge';
import {Separator} from '@/components/ui/separator';
import {useLocalStorage} from '@/hooks/use-local-storage';
import {suggestSymptomsFromPastEntries} from '@/ai/flows/suggest-symptoms-from-past-entries';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {Skeleton} from './ui/skeleton';

interface SymptomEntry {
  date: string;
  symptoms: string[];
}

const SymptomTracker: FC = () => {
  const [entries, setEntries] = useLocalStorage<SymptomEntry[]>('symptom-diary-entries', []);
  const [newSymptom, setNewSymptom] = useState<string>('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState<boolean>(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const todayISO = useMemo(() => new Date().toISOString().split('T')[0], []);

  const {todayEntry, pastEntries} = useMemo(() => {
    const sortedEntries = [...entries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const today = sortedEntries.find(e => e.date === todayISO);
    const past = sortedEntries.filter(e => e.date !== todayISO);
    return {todayEntry: today, pastEntries: past};
  }, [entries, todayISO]);

  const currentSymptoms = useMemo(() => todayEntry?.symptoms || [], [todayEntry]);

  const updateTodaySymptoms = (updatedSymptoms: string[]) => {
    let newEntries: SymptomEntry[];
    const entryExists = entries.some(e => e.date === todayISO);

    if (updatedSymptoms.length > 0) {
      if (entryExists) {
        newEntries = entries.map(e => (e.date === todayISO ? {...e, symptoms: updatedSymptoms} : e));
      } else {
        newEntries = [...entries, {date: todayISO, symptoms: updatedSymptoms}];
      }
    } else {
      newEntries = entries.filter(e => e.date !== todayISO);
    }
    setEntries(newEntries);
  };

  const handleAddSymptom = (symptom: string) => {
    const symptomToAdd = symptom.trim().charAt(0).toUpperCase() + symptom.trim().slice(1);
    if (!symptomToAdd || currentSymptoms.map(s => s.toLowerCase()).includes(symptomToAdd.toLowerCase())) {
      setNewSymptom('');
      return;
    }
    const updatedSymptoms = [...currentSymptoms, symptomToAdd];
    updateTodaySymptoms(updatedSymptoms);
    setNewSymptom('');
    setSuggestions(suggestions.filter(s => s.toLowerCase() !== symptomToAdd.toLowerCase()));
  };

  const handleRemoveSymptom = (symptomToRemove: string) => {
    const updatedSymptoms = currentSymptoms.filter(s => s !== symptomToRemove);
    updateTodaySymptoms(updatedSymptoms);
  };

  const handleDeleteEntry = (date: string) => {
    setEntries(entries.filter(e => e.date !== date));
  };

  const handleGetSuggestions = async () => {
    setIsLoadingSuggestions(true);
    setSuggestions([]);
    try {
      const result = await suggestSymptomsFromPastEntries({
        pastEntries: pastEntries,
        currentSymptoms: currentSymptoms,
      });
      const newSuggestions = result.suggestedSymptoms.filter(s => !currentSymptoms.includes(s));
      setSuggestions(newSuggestions);
    } catch (error) {
      console.error('AI suggestion error:', error);
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const userTimezoneOffset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() + userTimezoneOffset).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (!isClient) {
    return (
      <div className="grid md:grid-cols-5 gap-8">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-10 w-full" />
              <Separator className="my-4" />
              <Skeleton className="h-6 w-1/3 mb-4" />
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-8 w-24" />
                <Skeleton className="h-8 w-20" />
              </div>
            </CardContent>
            <CardFooter>
              <Skeleton className="h-20 w-full" />
            </CardFooter>
          </Card>
        </div>
        <div className="md:col-span-3">
          <Skeleton className="h-10 w-1/3 mb-4" />
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-6 w-24" />
                  <Skeleton className="h-6 w-16" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <Skeleton className="h-6 w-28" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-5 gap-8">
      <div className="md:col-span-2">
        <Card className="sticky top-8 shadow-lg border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl font-headline">
              <Stethoscope className="text-primary h-7 w-7" />
              Today's Entry
            </CardTitle>
            <CardDescription>{formatDate(todayISO)}</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                handleAddSymptom(newSymptom);
              }}
            >
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., Headache, Fatigue"
                  value={newSymptom}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewSymptom(e.target.value)}
                  aria-label="New symptom"
                />
                <Button type="submit" size="icon" aria-label="Add symptom">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </form>
            <Separator className="my-4" />
            <h4 className="font-semibold mb-3 text-foreground">Logged Symptoms:</h4>
            {currentSymptoms.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {currentSymptoms.map(symptom => (
                  <div
                    key={symptom}
                    className="flex items-center gap-x-2 rounded-md bg-secondary px-3 py-1.5 text-secondary-foreground"
                  >
                    <span className="text-sm font-medium">{symptom}</span>
                    <button
                      onClick={() => handleRemoveSymptom(symptom)}
                      aria-label={`Remove ${symptom}`}
                      className="group rounded-full p-0.5 transition-colors hover:bg-destructive/20"
                    >
                      <X className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-destructive-foreground" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No symptoms logged for today.</p>
            )}
          </CardContent>
          <CardFooter className="flex-col items-start gap-4 !pt-0">
            <Separator className="mb-4" />
            <div className="w-full">
              <h4 className="font-semibold text-foreground flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                AI Suggestions
              </h4>
              <p className="text-sm text-muted-foreground mt-1 mb-3">
                Based on past entries, you might also be feeling...
              </p>
              <Button onClick={handleGetSuggestions} disabled={isLoadingSuggestions || pastEntries.length === 0} className="w-full">
                {isLoadingSuggestions ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {isLoadingSuggestions ? 'Analyzing...' : 'Suggest Symptoms'}
              </Button>
              {pastEntries.length === 0 && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  You need at least one past entry to get suggestions.
                </p>
              )}
            </div>
            {suggestions.length > 0 && (
              <div className="w-full">
                <div className="flex flex-wrap gap-2">
                  {suggestions.map(s => (
                    <Button key={s} variant="outline" size="sm" onClick={() => handleAddSymptom(s)} className="bg-accent/20 border-accent/50 hover:bg-accent/40">
                      <Plus className="h-3 w-3 mr-1.5"/>
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </CardFooter>
        </Card>
      </div>

      <div className="md:col-span-3">
        <h2 className="text-3xl font-bold mb-4 font-headline">Past Entries</h2>
        <div className="space-y-4">
          {pastEntries.length > 0 ? (
            pastEntries.map(entry => (
              <Card key={entry.date} className="shadow-md">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="font-headline">{formatDate(entry.date)}</CardTitle>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleDeleteEntry(entry.date)} aria-label={`Delete entry for ${formatDate(entry.date)}`}>
                      <Trash2 className="h-5 w-5 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {entry.symptoms.map(symptom => (
                      <Badge key={symptom} variant="outline" className="text-base py-1 px-3 bg-secondary">
                        {symptom}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Alert className="border-2 border-dashed">
              <Stethoscope className="h-4 w-4" />
              <AlertTitle>No Past Entries Found</AlertTitle>
              <AlertDescription>
                Start by adding symptoms for today. Your history will appear here, helping you track patterns over time.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
};

export default SymptomTracker;
