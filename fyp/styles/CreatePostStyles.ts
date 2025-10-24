

import { StyleSheet, Dimensions } from "react-native";

const { width } = Dimensions.get("window");
const isSmallScreen = width < 375;

const darkMode = {
    backgroundColor: "#14171A",
    textColor: "#F5F8FA",
    inputBackgroundColor: "#1E272E",
    inputBorderColor: "#38444D",
    placeholderTextColor: "#657786",
    buttonBackgroundColor: "#1DA1F2",
    buttonTextColor: "#fff",
    removeButtonBackgroundColor: "rgba(0,0,0,0.7)",
    removeButtonIconColor: "#fff",
    headerIconColor: "#1DA1F2",
};

const lightMode = {
    backgroundColor: "#fff",
    textColor: "#000",
    inputBackgroundColor: "#f9f9f9",
    inputBorderColor: "#ddd",
    placeholderTextColor: "#888",
    buttonBackgroundColor: "#1DA1F2",
    buttonTextColor: "#fff",
    removeButtonBackgroundColor: "rgba(0,0,0,0.5)",
    removeButtonIconColor: "#fff",
    headerIconColor: "#1DA1F2",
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
    cancelText: {
        color: currentMode.textColor,
        fontSize: 16,
    },
    headerIconColor: {
        color: currentMode.headerIconColor,
    },
    postButton: {
        backgroundColor: currentMode.buttonBackgroundColor,
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 20,
    },
    disabledButton: {
        opacity: 0.6,
    },
    postButtonText: {
        color: currentMode.buttonTextColor,
        fontWeight: "bold",
        fontSize: 16,
    },
    input: {
        fontSize: 16,
        minHeight: 100,
        textAlignVertical: "top",
        padding: 10,
        borderWidth: 1,
        borderColor: currentMode.inputBorderColor,
        borderRadius: 10,
        backgroundColor: currentMode.inputBackgroundColor,
        color: currentMode.textColor,
    },
    imageContainer: {
        position: "relative",
        marginTop: 10,
        alignItems: "center",
    },
    previewImage: {
        width: "100%",
        height: 200,
        borderRadius: 10,
        resizeMode: "cover",
    },
    removeImageButton: {
        position: "absolute",
        top: 5,
        right: 5,
        backgroundColor: currentMode.removeButtonBackgroundColor,
        borderRadius: 15,
        padding: isSmallScreen ? 3 : 5,
    },
    removeButtonIconColor: {
        color: currentMode.removeButtonIconColor,
    },
    imageButton: {
        marginTop: 10,
        backgroundColor: currentMode.buttonBackgroundColor,
        paddingVertical: 10,
        borderRadius: 20,
        alignItems: "center",
    },
    imageButtonText: {
        color: currentMode.buttonTextColor,
        fontWeight: "bold",
        fontSize: 16,
    },
    errorText: {
        color: "red",
        marginTop: 10,
    },
    characterCount: {
        alignSelf: 'flex-end',
        color: currentMode.placeholderTextColor,
        marginTop: 5,
        fontSize: 12,
    },
    placeholderTextColor: {
        color: currentMode.placeholderTextColor,
    },
});