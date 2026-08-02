import RegisterForm from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <main className="mx-auto w-full max-w-[380px] px-[clamp(20px,6vw,24px)] py-[clamp(40px,9vh,90px)]">
      <RegisterForm />
    </main>
  );
}
