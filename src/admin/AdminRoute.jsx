import { Navigate } from "react-router-dom";
import { useCart } from "../Context/CartContext";

function AdminRoute ({children}){
    const {currentUser, dataLoaded} = useCart();

    if(!dataLoaded){
        return <div>Loading...</div>;
    }
    if(!currentUser){
        return <Navigate to="/" replace/>;
    }
    console.log("Current User:", currentUser);
    console.log("User Role:", currentUser?.role);
    console.log("Data Loaded:", dataLoaded);
    if(currentUser.role !=="admin"){
        return <Navigate to="/" replace/>;
    }
    return children;
}
export default AdminRoute;