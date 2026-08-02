import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-[380px] px-[clamp(20px,6vw,24px)] py-[clamp(40px,9vh,90px)]">
      <LoginForm />
    </main>
  );
}
