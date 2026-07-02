import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

function LogoutPage() {
    const navigate = useNavigate();

    useEffect(() => {
        localStorage.removeItem("customer_access_token");
        localStorage.removeItem("customer_profile");

        navigate("/login", { replace: true });
    }, [navigate]);

    return <div>登出中，請稍候...</div>;
}

export default LogoutPage;
