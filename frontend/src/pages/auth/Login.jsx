import AuthCard from "./components/AuthCard";
import AuthLayout from "./components/AuthLayout";
import LoginForm from "./components/LoginForm";

function Login() {
  return (
    <AuthLayout>
      <AuthCard
        title="Sign in to your workspace"
        description="Access your stored files, document-context chatbot, and semantic search."
      >
        <LoginForm />
      </AuthCard>
    </AuthLayout>
  );
}

export default Login;
