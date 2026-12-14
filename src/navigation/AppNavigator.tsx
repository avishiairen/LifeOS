import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

// Screens
import { TodayScreen } from '../screens/TodayScreen';
import { WorkoutScreen } from '../screens/WorkoutScreen';
import { StudiesScreen } from '../screens/StudiesScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { WeeklyReviewScreen } from '../screens/WeeklyReviewScreen';
import { AssignmentsScreen } from '../screens/AssignmentsScreen';
import { CareerScreen } from '../screens/CareerScreen';
import { CategoryManagerScreen } from '../screens/CategoryManagerScreen';

const Tab = createBottomTabNavigator();

// More Stack Wrapper to support seamless navigation to sub-modules
export const MoreStack: React.FC = () => {
  const [currentScreen, setCurrentScreen] = React.useState<'MoreHub' | 'WeeklyReview' | 'Assignments' | 'Career' | 'Categories'>('MoreHub');

  const navigationMock = {
    navigate: (screen: string, params?: any) => {
      if (screen === 'WeeklyReview' || screen === 'Assignments' || screen === 'Career' || screen === 'Categories') {
        setCurrentScreen(screen);
      } else if (params?.screen) {
        setCurrentScreen(params.screen);
      }
    },
    goBack: () => setCurrentScreen('MoreHub'),
  };

  switch (currentScreen) {
    case 'WeeklyReview':
      return <WeeklyReviewScreen navigation={navigationMock} />;
    case 'Assignments':
      return <AssignmentsScreen navigation={navigationMock} />;
    case 'Career':
      return <CareerScreen navigation={navigationMock} />;
    case 'Categories':
      return <CategoryManagerScreen navigation={navigationMock} />;
    case 'MoreHub':
    default:
      return <MoreScreen navigation={navigationMock} />;
  }
};

export const AppNavigator: React.FC = () => {
  const { colors, isDark } = useTheme();

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.accentLight,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.tabBar,
            borderTopColor: colors.border,
            height: 60,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '700',
            letterSpacing: 0.5,
          },
          tabBarIcon: ({ color, size, focused }) => {
            let iconName: any = 'ellipse';

            if (route.name === 'Today') {
              iconName = focused ? 'today' : 'today-outline';
            } else if (route.name === 'Progress') {
              iconName = focused ? 'stats-chart' : 'stats-chart-outline';
            } else if (route.name === 'Workout') {
              iconName = focused ? 'barbell' : 'barbell-outline';
            } else if (route.name === 'Studies') {
              iconName = focused ? 'book' : 'book-outline';
            } else if (route.name === 'More') {
              iconName = focused ? 'grid' : 'grid-outline';
            }

            return <Ionicons name={iconName} size={22} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Today" component={TodayScreen} />
        <Tab.Screen name="Progress" component={ProgressScreen} />
        <Tab.Screen name="Workout" component={WorkoutScreen} />
        <Tab.Screen name="Studies" component={StudiesScreen} />
        <Tab.Screen name="More" component={MoreStack} />
      </Tab.Navigator>
    </NavigationContainer>
  );
};
