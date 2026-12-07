import { Alert, Platform } from 'react-native';

// Alert.alert לא עובד בדפדפן — שם משתמשים בדיאלוגים של הדפדפן
export function confirmDelete(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'ביטול', style: 'cancel' },
    { text: 'מחק', style: 'destructive', onPress: onConfirm },
  ]);
}

export function notify(title: string, message: string, onClose?: () => void) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
    onClose?.();
    return;
  }
  Alert.alert(title, message, [{ text: 'אוקיי', onPress: onClose }]);
}
