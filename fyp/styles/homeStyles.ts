import { StyleSheet, Dimensions } from "react-native";

const { width } = Dimensions.get("window");

const darkMode = {
    backgroundColor: "#14171A",
    textColor: "#F5F8FA",
    postBackgroundColor: "#1E272E",
    inputBackgroundColor: "#1E272E",
    postTextColor: "#E1E8ED",
    buttonColor: "#1DA1F2",
    timestampColor: "#657786",
    avatarBorderColor: "#1DA1F2",
};

const lightMode = {
    backgroundColor: "#fff",
    textColor: "#000",
    postBackgroundColor: "#F5F8FA",
    inputBackgroundColor: "#f9f9f9",
    postTextColor: "#000",
    buttonColor: "#1DA1F2",
    timestampColor: "#657786",
    avatarBorderColor: "#1DA1F2",
};

const isDarkMode = true;
const currentMode = isDarkMode ? darkMode : lightMode;

export default StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: currentMode.backgroundColor,
        padding: 15,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
    },
    headerText: {
        color: currentMode.textColor,
        fontSize: 24,
        fontWeight: "bold",
    },
    logoutButton: {
        backgroundColor: currentMode.buttonColor,
        padding: 10,
        borderRadius: 20,
    },
    logoutText: {
        color: "#fff",
    },
    postContainer: {
        backgroundColor: currentMode.postBackgroundColor,
        marginBottom: 15,
        borderRadius: 10,
        padding: 10,
    },
    userInfo: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 8,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 10,
        borderWidth: 2,
        borderColor: currentMode.avatarBorderColor,
    },
    userName: {
        color: currentMode.textColor,
        fontWeight: "bold",
    },

    
    postContent: {
        color: currentMode.postTextColor,
        fontSize: 16,
        marginBottom: 10,
    },
    postImage: {
        width: "100%",
        height: 250,
        borderRadius: 10,
        resizeMode: "cover",
    },
    timestamp: {
        color: currentMode.timestampColor,
        fontSize: 12,
        marginTop: 8,
    },
    username: {
        color: "#657786",
        fontSize: 10,
    },
    errorText: {
        color: 'red',
        marginTop: 10,
    },
    textColor: { 
        color: currentMode.textColor,
    },
    
});