import { createUserWithEmailAndPassword,signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "./firebase";

//register
export const registerUser = async(EmailAuthCredential, password) => {
    try{
        await createUserWithEmailAndPassword(auth,email, password);
        localStorage.setItem("savvix_uid",auth.currentUser.uid);
        alert("✔Account created successifully!");
    } catch(error) {
        alert("Error:" + error.message);
    }
    };

    //login
    export const loginUser = async(email,password) => {
        try {
            await signInWithEmailAndPassword(auth, email,password);
            localStorage.setItem("savvix_uid",auth.currentUser.uid);
            alert("✔logged in successifully");
        } catch(error) {
            alert("Error :" + error.message);
        }
    };
    localStorage.setItem("savvix_uid", auth.currentUser.uid);