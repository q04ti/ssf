import { isSupabaseConfigured, supabase } from './supabase';
import { deleteStoredImage, uploadUnitImage } from './uploads';

export interface ProgramPhoto {
  id: string;
  program_id: string;
  unit_id: string;
  uploaded_by: string;
  image_url: string;
  created_at: string;
}

/**
 * Photos for a program, newest first. Returns null when the photo wall is not available yet
 * (the program_photos table is missing), so the page can hide the whole section.
 */
export async function listProgramPhotos(programId: string): Promise<ProgramPhoto[] | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('program_photos')
    .select('id, program_id, unit_id, uploaded_by, image_url, created_at')
    .eq('program_id', programId)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) return null;
  return (data ?? []) as ProgramPhoto[];
}

/** Uploads one image and saves its row. Throws an Error with a plain message on failure. */
export async function addProgramPhoto(programId: string, unitId: string, userId: string, file: File): Promise<ProgramPhoto> {
  if (!supabase) throw new Error('Photos are not available right now.');
  const imageUrl = await uploadUnitImage(file, unitId, 'photos');
  const { data, error } = await supabase
    .from('program_photos')
    .insert({ program_id: programId, unit_id: unitId, uploaded_by: userId, image_url: imageUrl })
    .select('id, program_id, unit_id, uploaded_by, image_url, created_at')
    .single();
  if (error || !data) {
    await deleteStoredImage(imageUrl);
    throw new Error(error?.message || 'Could not save the photo.');
  }
  return data as ProgramPhoto;
}

export async function deleteProgramPhoto(photo: ProgramPhoto): Promise<void> {
  if (!supabase) throw new Error('Photos are not available right now.');
  const { error } = await supabase.from('program_photos').delete().eq('id', photo.id);
  if (error) throw new Error(error.message);
  await deleteStoredImage(photo.image_url);
}
