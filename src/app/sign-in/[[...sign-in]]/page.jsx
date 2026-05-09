import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-stone-100 via-violet-50 to-fuchsia-50 p-6">
      <SignIn />
    </div>
  );
}
