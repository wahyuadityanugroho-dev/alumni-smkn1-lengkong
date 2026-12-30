import { BackLink } from "@/components/back-link";
import { NewChat } from "@/components/start-chat";
import { PageTitle } from "@/components/ui";
import { requireMember } from "@/lib/auth";
export default async function Page() {
  await requireMember();
  return <div className="max-w-xl space-y-4"><BackLink href="/chat">Chat</BackLink><PageTitle title="Chat baru" /><div className="panel p-5"><NewChat /></div></div>;
}
