import LoginForm from "../_component/login-form";

type PageProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

export default function LoginPage({ searchParams }: PageProps) {
  const registered = searchParams?.registered === "1";
  return <LoginForm registered={registered} />;
}
