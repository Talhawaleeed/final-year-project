
import { StyleSheet, Dimensions } from "react-native";

const { width, height } = Dimensions.get("window");


const MOBILE_MAX_WIDTH = 600;
const TABLET_MAX_WIDTH = 960;
const MAX_WEB_WIDTH = 800;


const darkMode = {
  backgroundColor: "#000000",
  textColor: "#FFFFFF",
  postBackgroundColor: "#1C1C1C",
  inputBackgroundColor: "#1C1C1C",
  postTextColor: "#D9D9D9",
  buttonColor: "#1DA1F2",
  timestampColor: "#8899A6",
  avatarBorderColor: "#1DA1F2",
};


const lightMode = {
  backgroundColor: "#FFFFFF",
  textColor: "#0F1419",
  postBackgroundColor: "#FFFFFF",
  inputBackgroundColor: "#F7F9FA",
  postTextColor: "#0F1419",
  buttonColor: "#1DA1F2",
  timestampColor: "#657786",
  avatarBorderColor: "#1DA1F2",
};

const isDarkMode = true; 
const currentMode = isDarkMode ? darkMode : lightMode;

export const twitterBlue = "#1DA1F2";

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: currentMode.backgroundColor,
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: width * 0.02, 
  },
  profileContainer: {
    alignItems: "flex-start", 
    backgroundColor: currentMode.backgroundColor,
    width: "100%",
    paddingVertical: height * 0.02, 
    paddingHorizontal: width * 0.04,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: currentMode.postBackgroundColor,
  },
  profileImage: {
    width: width < MOBILE_MAX_WIDTH ? width * 0.2 : 70,
    height: width < MOBILE_MAX_WIDTH ? width * 0.2 : 70,
    borderRadius: width < MOBILE_MAX_WIDTH ? width * 0.1 : 35,
    borderWidth: 4,
    borderColor: currentMode.backgroundColor,
    position: "absolute",
    left: width * 0.04,
    top: height * 0.02,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: width < MOBILE_MAX_WIDTH ? width * 0.2 + 10 : 70 + 10, 
    marginLeft: width * 0.04,
    justifyContent: "space-between", 
    width: "100%", 
    paddingRight: width * 0.04, 
  },
  nameAndVerified: {
    flexDirection: "row",
    alignItems: "center",
  },
  username: {
    fontSize: width < MOBILE_MAX_WIDTH ? width * 0.05 : 20,
    fontWeight: "bold",
    color: currentMode.textColor,
  },
  verifiedIcon: {
    fontSize: width < MOBILE_MAX_WIDTH ? width * 0.045 : 18,
    color: twitterBlue,
    marginLeft: 5,
  },
  editProfileButton: {
    paddingHorizontal: width < MOBILE_MAX_WIDTH ? 10 : 12,
    paddingVertical: height < MOBILE_MAX_WIDTH ? 6 : 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: currentMode.buttonColor,
  },
  editProfileButtonText: {
    color: currentMode.buttonColor,
    fontSize: width < MOBILE_MAX_WIDTH ? 12 : 14,
    fontWeight: "bold",
  },
  handle: {
    fontSize: width < MOBILE_MAX_WIDTH ? width * 0.04 : 16,
    color: currentMode.timestampColor,
    marginLeft: width * 0.04,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    width: "100%",
    paddingVertical: height * 0.015,
    paddingHorizontal: width * 0.04,
    marginTop: height * 0.01,
  },
  statsText: {
    fontSize: width < MOBILE_MAX_WIDTH ? width * 0.035 : 14,
    color: currentMode.textColor,
    marginRight: width * 0.03,
  },
  tabsRow: {
    flexDirection: "row",
    width: "100%",
    backgroundColor: currentMode.backgroundColor,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: currentMode.postBackgroundColor,
  },
  tabButton: {
    flex: 1,
    paddingVertical: height * 0.015,
    alignItems: "center",
    justifyContent: "center",
  },
  tabButtonText: {
    fontSize: width < MOBILE_MAX_WIDTH ? width * 0.038 : 14,
    color: currentMode.timestampColor,
    fontWeight: "bold",
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: twitterBlue,
  },
  activeTabText: {
    color: currentMode.textColor,
  },
  

  postGridItem: {
    aspectRatio: 1,
    width: MAX_WEB_WIDTH / 3 - 10, 
    flexBasis: '33.33%',
    margin: 5,
    backgroundColor: currentMode.postBackgroundColor,
    justifyContent: "center",
    alignItems: "center",
  },

 
  postGridImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },



  videoIndicator: {
    position: "absolute",
    bottom: 5,
    right: 5,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 4,
    borderRadius: 4,
  },
  videoIcon: {
    fontSize: 12,
    color: currentMode.textColor,
    fontWeight: "bold",
  },
  textPost: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: currentMode.postBackgroundColor,
    padding: width * 0.03,
  },
  textPostContent: {
    color: currentMode.postTextColor,
    textAlign: "left",
    fontSize: width < MOBILE_MAX_WIDTH ? width * 0.035 : 14,
    lineHeight: width < MOBILE_MAX_WIDTH ? 20 : 22,
  },
  contentPlaceholder: {
    alignItems: "center",
    marginTop: height * 0.05,
  },
  contentPlaceholderText: {
    fontSize: width < MOBILE_MAX_WIDTH ? width * 0.04 : 16,
    color: currentMode.timestampColor,
  },
  errorText: {
    fontSize: width < MOBILE_MAX_WIDTH ? width * 0.045 : 16,
    color: "#ff4c4c",
  },

});