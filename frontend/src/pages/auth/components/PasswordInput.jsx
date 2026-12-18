import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import Input from "../../../components/common/Input";

function PasswordInput({ id, label, showIcon = true, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      id={id}
      label={label}
      type={visible ? "text" : "password"}
      icon={showIcon ? <Lock size={17} /> : undefined}
      rightElement={
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      }
      {...props}
    />
  );
}

export default PasswordInput;
