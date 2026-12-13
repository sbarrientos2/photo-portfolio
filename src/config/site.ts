/**
 * Site-wide copy and settings. Edit freely: this is the one place for
 * text that isn't managed from the admin.
 */
export const site = {
  name: 'Sebastian Barrientos',
  shortName: 'S. Barrientos',
  tagline: 'Travel & documentary photography',
  description:
    'Travel and documentary photography by Sebastian Barrientos: landscapes, wildlife and everyday life from South America, Southeast Asia and Oceania.',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://photo-portfolio-khaki.vercel.app',

  intro: {
    statement: 'Photographs from the road: the places, the people and the quiet moments in between.',
    body: 'Photography is how I remember the world. Together with my partner Ruth, I travel slowly and photograph what stays with us: the light on a mountain, a bird in the canopy, a stranger’s smile at a market stall.',
  },

  about: {
    // Optional portrait for the About page (a Cloudinary URL works best).
    portrait: '' as string,
    paragraphs: [
      'I’m Sebastian, a photographer drawn to the places where landscape, wildlife and everyday life meet. This site collects the frames I keep coming back to: from the Andes above Santiago to the Colombian cloud forest, the beaches of Lombok and the coastlines of Australia.',
      'I travel slowly, usually with my partner Ruth, who has a way of noticing the scene before I do. We stay long enough to learn when the light is best, which market opens first, and where the birds gather at dawn.',
      'I photograph with a Sony A7 IV and a small kit, favouring natural light and an honest edit. Every image here is a real moment, presented as close as possible to how it felt to be there.',
    ],
    focus: ['Landscapes & mountains', 'Wildlife & birds', 'Travel & street', 'People & culture'],
  },

  // Leave blank to hide. Shown on the About page and footer.
  contact: {
    email: '' as string,
    instagram: '' as string, // handle without @
  },

  /** Show lens and exposure (e.g. "600mm · ƒ/6.3 · 1/60 s · ISO 6400") under photos in the viewer. */
  showCameraDetails: true as boolean,

  /** Thematic galleries. Photos are tagged with these ids in the admin. */
  themes: [
    {
      id: 'landscapes',
      title: 'Landscapes',
      blurb: 'Mountains, coastlines and the shape of the land.',
    },
    {
      id: 'wildlife',
      title: 'Wildlife',
      blurb: 'Birds and animals, on their own terms.',
    },
    {
      id: 'people',
      title: 'People & Culture',
      blurb: 'Everyday life, markets, traditions and portraits.',
    },
  ],
} as const;

export type ThemeId = (typeof site.themes)[number]['id'];
