/** Camera details read from a photo's file. GPS is deliberately never read. */
export interface PhotoExif {
  camera?: string;
  lens?: string;
  /** mm */
  focal?: number;
  /** f-number */
  aperture?: number;
  /** seconds */
  shutter?: number;
  iso?: number;
  /** YYYY-MM-DD, as the camera's clock had it */
  takenAt?: string;
}

export interface Photo {
  id: string;
  categoryId: string;
  src: string;
  caption: string | null;
  description: string | null;
  width: number | null;
  height: number | null;
  themes: string[];
  featured: boolean;
  sortOrder: number;
  exif: PhotoExif | null;
}

export interface Destination {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  coverImage: string | null;
  parentId: string | null;
  sortOrder: number;
  photos: Photo[];
}

/** A photo reference stored inside a story (copied, so stories survive photo edits). */
export interface StoryImage {
  src: string;
  width: number | null;
  height: number | null;
  caption?: string | null;
}

export type StoryBlock =
  | { id: string; type: 'text'; text: string }
  | { id: string; type: 'photo'; image: StoryImage; size: 'full' | 'wide' | 'text' }
  | { id: string; type: 'row'; images: StoryImage[] };

export interface Story {
  id: string;
  title: string;
  dek: string | null;
  destinationId: string | null;
  coverImage: string | null;
  coverWidth: number | null;
  coverHeight: number | null;
  blocks: StoryBlock[];
  published: boolean;
  publishedAt: string | null;
  sortOrder: number;
}

export interface Site {
  destinations: Destination[];
  stories: Story[];
}
