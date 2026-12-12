import type { Metadata } from 'next';
import { getSite } from '@/lib/data';
import { placeName, publishedStories, storyCover } from '@/lib/site-helpers';
import StoryCard from '@/components/site/StoryCard';
import { Container, PageIntro } from '@/components/site/Section';

export const metadata: Metadata = {
  title: 'Stories',
  description: 'Photo essays and notes from the road.',
};

export default async function StoriesPage() {
  const s = await getSite();
  const stories = publishedStories(s);
  const place = (id: string | null) => (id ? placeName(s.destinations, id) : null);

  return (
    <>
      <PageIntro eyebrow="Journal" title="Stories">
        Longer photo essays: the context behind the pictures, the people we met and what it took to get there.
      </PageIntro>

      <Container>
        {stories.length === 0 ? (
          <p className="border-t border-rule py-16 font-serif text-2xl italic text-ink-3">
            The first stories are being written.
          </p>
        ) : (
          <>
            <StoryCard story={stories[0]} cover={storyCover(stories[0])} place={place(stories[0].destinationId)} size="feature" />
            {stories.length > 1 && (
              <div className="mt-[clamp(4rem,8vw,7rem)] grid gap-x-8 gap-y-16 border-t border-rule pt-[clamp(3rem,6vw,5rem)] md:grid-cols-2 lg:grid-cols-3">
                {stories.slice(1).map((st) => (
                  <StoryCard key={st.id} story={st} cover={storyCover(st)} place={place(st.destinationId)} />
                ))}
              </div>
            )}
          </>
        )}
      </Container>
    </>
  );
}
