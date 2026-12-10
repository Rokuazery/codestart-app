import { Suspense } from "react";
import { JoinForm } from "@/components/contest/join-form";
import { openSession } from "@/lib/contest/live-session";

export default function Home() {
  return (
    <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-2 lg:overflow-hidden">
      <section className="h-[46dvh] overflow-hidden rounded-box border border-base-300 bg-base-200 lg:h-auto lg:min-h-0">
        <iframe
          title="CodeStart"
          src="https://www.canva.com/design/DAHbWZmWL6k/NvnKcVYHTCKLjBKIoJHf_g/view?embed"
          allowFullScreen
          className="h-full w-full"
        />
      </section>
      <section className="flex min-h-0 items-center overflow-y-auto rounded-box border border-base-300 bg-base-200 p-6 lg:p-10">
        <div className="mx-auto w-full max-w-md">
          <Suspense fallback={null}>
            <HomeGate />
          </Suspense>
        </div>
      </section>
    </main>
  );
}

async function HomeGate() {
  const session = await openSession();
  if (session) return <WelcomeMessage name={session.name} />;
  return <JoinForm />;
}

function WelcomeMessage({ name }: { name: string }) {
  return (
    <div className="flex flex-col items-start gap-5">
      <div>
        <p className="text-sm opacity-70">Halo, {name}</p>
        <h1 className="mt-2 text-2xl font-semibold leading-snug">
          Belajar bareng yuk bersama kami mahasiswa Computer Science @BINUS University!
        </h1>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href="/problems" className="btn btn-primary">Mulai!</a>
        <a href="/leaderboard" className="btn">Leaderboard</a>
      </div>
    </div>
  );
}
