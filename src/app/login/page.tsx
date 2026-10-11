import LoginForm from "@/components/auth/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-[380px] px-[clamp(20px,6vw,24px)] py-[clamp(40px,9vh,90px)]">
      <LoginForm next={typeof next === "string" ? next : ""} />
    </main>
  );
}
