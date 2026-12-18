import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Mail, User } from "lucide-react";
import Input from "../../../components/common/Input";
import PasswordInput from "./PasswordInput";
import Button from "../../../components/common/Button";
import { useSignup } from "../services/loginService";

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: "", color: "bg-slate-200" };

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  if (password.length < 8) {
    return { score: 1, label: "Use at least 8 characters", color: "bg-amber-500" };
  }
  if (score === 1) {
    return { score: 1, label: "Basic", color: "bg-amber-500" };
  }
  if (score === 2) {
    return { score: 2, label: "Good", color: "bg-blue-500" };
  }
  return { score: 3, label: "Strong", color: "bg-emerald-500" };
}

function SignupForm() {
  const navigate = useNavigate();
  const signup = useSignup();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});

  const strength = getPasswordStrength(form.password);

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

  const validate = () => {
    const newErrors = {};
    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();

    if (!trimmedName) {
      newErrors.name = "Name is required";
    } else if (trimmedName.length > 100) {
      newErrors.name = "Name cannot exceed 100 characters";
    }

    if (!trimmedEmail) {
      newErrors.email = "Email is required";
    } else if (trimmedEmail.length > 255) {
      newErrors.email = "Email cannot exceed 255 characters";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = "Enter a valid email address";
    }

    if (form.password.length < 8) {
      newErrors.password = "Password must contain at least 8 characters";
    } else if (new TextEncoder().encode(form.password).length > 1024) {
      newErrors.password = "Password is too long";
    }

    if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    try {
      await signup.mutateAsync({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      navigate("/home", { replace: true });
    } catch (error) {
      const status = error.response?.status;

      if (status === 409) {
        setErrors({
          email: "An account with this email already exists.",
        });
      } else if (status === 400) {
        setErrors({
          form:
            error.response?.data?.message || "Please check your information.",
        });
      } else {
        setErrors({
          form:
            error.response?.data?.message ||
            "Unable to create your account. Please try again.",
        });
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        id="name"
        name="name"
        label="Full name"
        placeholder="Alex Rivera"
        icon={<User size={17} />}
        value={form.name}
        onChange={handleChange}
        error={errors.name}
        autoComplete="name"
      />

      <Input
        id="email"
        name="email"
        type="email"
        label="Work or personal email"
        placeholder="you@company.com"
        icon={<Mail size={17} />}
        value={form.email}
        onChange={handleChange}
        error={errors.email}
        autoComplete="email"
      />

      <div className="space-y-2">
        <PasswordInput
          id="password"
          name="password"
          label="Password"
          placeholder="Minimum 8 characters"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="new-password"
        />

        {form.password && (
          <div className="space-y-1">
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((step) => (
                <div
                  key={step}
                  className={`h-1 rounded-full transition-colors ${
                    strength.score >= step
                      ? strength.color
                      : "bg-slate-200 dark:bg-slate-800"
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Password strength:{" "}
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {strength.label}
              </span>
            </p>
          </div>
        )}
      </div>

      <PasswordInput
        id="confirmPassword"
        name="confirmPassword"
        label="Confirm password"
        placeholder="Re-enter your password"
        value={form.confirmPassword}
        onChange={handleChange}
        error={errors.confirmPassword}
        autoComplete="new-password"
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
          loading={signup.isPending}
          disabled={signup.isPending}
        >
          <span>Create cloud workspace</span>
          {!signup.isPending && <ArrowRight size={16} />}
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5 text-center text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
        <span className="truncate">Cloud vault</span>
        <span className="truncate">RAG indexing</span>
        <span className="truncate">Smart search</span>
      </div>

      <p className="pt-1 text-center text-sm text-slate-500 dark:text-slate-400">
        Already have a workspace?{" "}
        <Link
          to="/login"
          className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}

export default SignupForm;
