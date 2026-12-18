import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Mail } from "lucide-react";
import Input from "../../../components/common/Input";
import PasswordInput from "./PasswordInput";
import Button from "../../../components/common/Button";
import { useLogin } from "../services/loginService";

function LoginForm() {
  const navigate = useNavigate();
  const login = useLogin();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));

    setErrors((prev) => ({
      ...prev,
      [e.target.name]: "",
      form: "",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    if (!form.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      newErrors.email = "Enter a valid email address";
    }

    if (!form.password) {
      newErrors.password = "Password is required";
    }

    if (Object.keys(newErrors).length) {
      setErrors(newErrors);
      return;
    }

    try {
      await login.mutateAsync({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      navigate("/home", { replace: true });
    } catch (error) {
      const status = error.response?.status;

      if (status === 401) {
        setErrors({
          form: "Invalid email or password.",
        });
      } else if (status === 403) {
        setErrors({
          form: "Your account is inactive. Please contact support.",
        });
      } else {
        setErrors({
          form:
            error.response?.data?.message ||
            "Unable to sign in. Please try again.",
        });
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        id="email"
        name="email"
        type="email"
        label="Email address"
        placeholder="you@company.com"
        icon={<Mail size={17} />}
        value={form.email}
        onChange={handleChange}
        error={errors.email}
        autoComplete="email"
      />

      <PasswordInput
        id="password"
        name="password"
        label="Password"
        placeholder="Enter your password"
        value={form.password}
        onChange={handleChange}
        error={errors.password}
        autoComplete="current-password"
      />

      {errors.form && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
        >
          <AlertCircle
            size={17}
            className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
          />
          <span>{errors.form}</span>
        </div>
      )}

      <div className="pt-1">
        <Button
          type="submit"
          block
          loading={login.isPending}
          disabled={login.isPending}
        >
          <span>Sign in to workspace</span>
          {!login.isPending && <ArrowRight size={16} />}
        </Button>
      </div>

      <p className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
        Documents remain isolated to your private RAG index.
      </p>

      <p className="pt-1 text-center text-sm text-slate-500 dark:text-slate-400">
        New to Kumonole?{" "}
        <Link
          to="/signup"
          className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          Create a workspace
        </Link>
      </p>
    </form>
  );
}

export default LoginForm;
