import { notFound } from 'next/navigation';
import { getSiteStrict } from '@/lib/data';
import StoryEditor from '@/components/admin/StoryEditor';

export default async function EditStoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getSiteStrict();
  const story = s.stories.find((x) => x.id === id);
  if (!story) notFound();
  return <StoryEditor story={story} destinations={s.destinations} />;
}
