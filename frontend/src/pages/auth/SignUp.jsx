import AuthCard from "./components/AuthCard";
import AuthLayout from "./components/AuthLayout";
import SignupForm from "./components/SignUpForm";

function Signup() {
  return (
    <AuthLayout>
      <AuthCard
        title="Create your workspace"
        description="Launch encrypted cloud storage with automatic RAG indexing and context-aware Q&A."
      >
        <SignupForm />
      </AuthCard>
    </AuthLayout>
  );
}

export default Signup;
