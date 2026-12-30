import { isSupabaseConfigured, supabase } from './supabase';

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface Poll {
  id: string;
  question: string;
  closes_at: string | null;
  created_at: string;
  my_vote: string | null;
  total_votes: number;
  options: PollOption[];
}

export function isPollOpen(poll: Pick<Poll, 'closes_at'>): boolean {
  return !poll.closes_at || new Date(poll.closes_at).getTime() > Date.now();
}

/** Polls of a unit, newest first. Null when polls are not set up in the database yet, so the card can hide. */
export async function listUnitPolls(unitId: string): Promise<Poll[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.rpc('get_unit_polls', { target_unit_id: unitId });
  if (error || !Array.isArray(data)) return null;
  return (data as Poll[]).map((p) => ({ ...p, options: p.options ?? [] }));
}

export async function voteOnPoll(pollId: string, optionId: string): Promise<void> {
  if (!supabase) throw new Error('Polls are not available right now.');
  const { error } = await supabase.rpc('vote_on_poll', { target_poll_id: pollId, target_option_id: optionId });
  if (error) throw new Error(error.message);
}

export async function createPoll(unitId: string, question: string, options: string[], closesAt: string | null): Promise<void> {
  if (!supabase) throw new Error('Polls are not available right now.');
  const { error } = await supabase.rpc('create_poll', {
    target_unit_id: unitId,
    poll_question: question,
    option_labels: options,
    poll_closes_at: closesAt,
  });
  if (error) throw new Error(error.message);
}

export async function deletePoll(pollId: string): Promise<void> {
  if (!supabase) throw new Error('Polls are not available right now.');
  const { error } = await supabase.from('polls').delete().eq('id', pollId);
  if (error) throw new Error(error.message);
}
