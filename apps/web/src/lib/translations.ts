import type { Lang } from "./i18n";

export const translations = {
  en: {
    // Metadata
    pageTitle: "Uply — Website & API Monitoring",
    pageDescription:
      "Monitor customer websites, detect incidents, and track recovery in one centralized workspace.",

    // Home Page
    home: {
      hero: {
        signal1: "Quick checks, timely alerts",
        signal2: "One incident, not fifty notifications",
        signal3: "Clear history for each monitor",
        signal4: "Permissions by workspace",
      },
      features: {
        easyMonitoring: {
          title: "Easy-to-read monitoring",
          description:
            "Know what error happened, when it started, and if it recovered without digging through messy logs.",
        },
        smartAlerts: {
          title: "Only alert when needed",
          description:
            "Set an error threshold to confirm downtime before Uply creates an incident.",
        },
        schedule: {
          title: "Check on schedule",
          description:
            "Worker runs on schedule to continuously check without slowing down your dashboard.",
        },
        privacy: {
          title: "Private by workspace",
          description:
            "Each member only sees monitors and incidents from their own team.",
        },
        recovery: {
          title: "Automatic recovery tracking",
          description:
            "When service is stable again, the incident closes and the full timeline is preserved.",
        },
      },
      workflow: {
        step1: {
          title: "Add URL",
          description:
            "Enter website or API endpoint and choose check frequency.",
        },
        step2: {
          title: "Let Uply confirm",
          description:
            "Multiple consecutive failures merge into one incident. Brief network glitches are ignored.",
        },
        step3: {
          title: "Share results",
          description:
            "The team gets clear status, response history, and specific recovery time.",
        },
      },
      cta: "Get Started",
    },

    // Auth Pages
    auth: {
      displayName: "Your Name",
      displayNamePlaceholder: "John Doe",
      email: "Email Address",
      emailPlaceholder: "you@example.com",
      password: "Password",
      passwordPlaceholder: "••••••••",
      login: "Sign In",
      register: "Sign Up",
      noAccount: "Don't have an account?",
      haveAccount: "Already have an account?",
      forgotPassword: "Forgot password?",
      errors: {
        generic: "An error occurred. Please try again.",
      },
    },

    // Dashboard
    dashboard: {
      title: "Dashboard",
      noMonitors: "No monitors yet",
      addMonitor: "Add Monitor",
      editMonitor: "Edit Monitor",
      deleteMonitor: "Delete",
      status: "Status",
      lastCheck: "Last Check",
      nextCheck: "Next Check",
      uptime: "Uptime",
      responseTime: "Response Time",
    },

    // Common
    common: {
      settings: "Settings",
      logout: "Sign Out",
      language: "Language",
      workspaces: "Workspaces",
      switchWorkspace: "Switch Workspace",
      addWorkspace: "Add Workspace",
      members: "Members",
      inviteMembers: "Invite Members",
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      close: "Close",
      loading: "Loading...",
      error: "Error",
      success: "Success",
    },

    // Dashboard additional
    dashboardAdditional: {
      loadingWorkspace: "Loading your workspace...",
      noMonitors: "No monitors yet",
      monitorsDescription: "Websites and APIs in this workspace",
      total: "Total",
      accountVerified: "Account Verified",
      fullAuthFlow: "Your complete authentication flow is ready.",
      authFeatures: [
        "User record in PostgreSQL",
        "Owner role in workspace",
        "Signed HttpOnly session",
      ],
      backHome: "Back to home",
      welcomeBack: "Great to see you again, {name}.",
      accountSecure: "Your account and secure login session are active.",
      addMonitorButton: "Add Monitor (Coming Soon)",
      setupDescription:
        "Authentication is complete. Creating and scheduling actual monitors is the next product milestone.",
    },
  },

  vi: {
    // Metadata
    pageTitle: "Uply — Giám sát Website và API",
    pageDescription:
      "Giám sát website của khách hàng, phát hiện sự cố và theo dõi phục hồi trong một workspace tập trung.",

    // Home Page
    home: {
      hero: {
        signal1: "Kiểm tra nhanh, cảnh báo đúng lúc",
        signal2: "Một sự cố, không phải năm mươi thông báo",
        signal3: "Lịch sử rõ ràng cho từng monitor",
        signal4: "Phân quyền theo workspace",
      },
      features: {
        easyMonitoring: {
          title: "Theo dõi dễ đọc, dễ hiểu",
          description:
            "Biết lỗi gì xảy ra, bắt đầu khi nào và đã phục hồi chưa mà không cần lục log rối rắm.",
        },
        smartAlerts: {
          title: "Chỉ cảnh báo khi cần",
          description:
            "Ngưỡng lỗi xác nhận downtime trước khi Uply tạo sự cố.",
        },
        schedule: {
          title: "Theo lịch từng phút",
          description:
            "Worker chạy theo lịch giúp kiểm tra liên tục mà không làm chậm dashboard.",
        },
        privacy: {
          title: "Riêng tư theo workspace",
          description:
            "Mỗi thành viên chỉ thấy monitor và sự cố thuộc đội của mình.",
        },
        recovery: {
          title: "Tự động ghi nhận phục hồi",
          description:
            "Khi dịch vụ ổn định trở lại, sự cố được đóng và toàn bộ timeline vẫn được lưu.",
        },
      },
      workflow: {
        step1: {
          title: "Thêm URL",
          description:
            "Nhập website hoặc endpoint API và chọn tần suất kiểm tra.",
        },
        step2: {
          title: "Để Uply xác nhận",
          description:
            "Nhiều lần lỗi liên tiếp sẽ gộp thành một sự cố. Lỗi mạng thoáng qua sẽ bị bỏ qua.",
        },
        step3: {
          title: "Chia sẻ kết quả",
          description:
            "Cả đội nhận được trạng thái rõ ràng, lịch sử phản hồi và thời điểm phục hồi cụ thể.",
        },
      },
      cta: "Bắt Đầu",
    },

    // Auth Pages
    auth: {
      displayName: "Tên của bạn",
      displayNamePlaceholder: "Nguyễn Văn A",
      email: "Địa chỉ email",
      emailPlaceholder: "ban@example.com",
      password: "Mật khẩu",
      passwordPlaceholder: "••••••••",
      login: "Đăng Nhập",
      register: "Đăng Ký",
      noAccount: "Chưa có tài khoản?",
      haveAccount: "Đã có tài khoản?",
      forgotPassword: "Quên mật khẩu?",
      errors: {
        generic: "Đã có lỗi xảy ra. Vui lòng thử lại.",
      },
    },

    // Dashboard
    dashboard: {
      title: "Bảng Điều Khiển",
      noMonitors: "Chưa có monitor nào",
      addMonitor: "Thêm Monitor",
      editMonitor: "Chỉnh Sửa Monitor",
      deleteMonitor: "Xóa",
      status: "Trạng Thái",
      lastCheck: "Kiểm Tra Cuối Cùng",
      nextCheck: "Kiểm Tra Tiếp Theo",
      uptime: "Thời Gian Hoạt Động",
      responseTime: "Thời Gian Phản Hồi",
    },

    // Common
    common: {
      settings: "Cài Đặt",
      logout: "Đăng Xuất",
      language: "Ngôn Ngữ",
      workspaces: "Workspace",
      switchWorkspace: "Chuyển Workspace",
      addWorkspace: "Thêm Workspace",
      members: "Thành Viên",
      inviteMembers: "Mời Thành Viên",
      save: "Lưu",
      cancel: "Hủy",
      delete: "Xóa",
      edit: "Chỉnh Sửa",
      close: "Đóng",
      loading: "Đang Tải...",
      error: "Lỗi",
      success: "Thành Công",
    },

    // Dashboard additional
    dashboardAdditional: {
      loadingWorkspace: "Đang tải workspace của bạn...",
      noMonitors: "Chưa có monitor",
      monitorsDescription: "Website và API trong workspace này",
      total: "Tổng",
      accountVerified: "Tài Khoản Đã Xác Thực",
      fullAuthFlow: "Luồng xác thực đầy đủ của bạn đã sẵn sàng.",
      authFeatures: [
        "Bản ghi người dùng trong PostgreSQL",
        "Quyền owner trong workspace",
        "Phiên HttpOnly đã ký",
      ],
      backHome: "Quay lại trang chủ",
      welcomeBack: "Rất vui được gặp lại, {name}.",
      accountSecure: "Tài khoản và phiên đăng nhập bảo mật của bạn đang hoạt động.",
      addMonitorButton: "Sắp có tính năng thêm monitor",
      setupDescription:
        "Xác thực đã hoàn tất. Tạo và lên lịch monitor thực tế là mốc sản phẩm tiếp theo.",
    },
  },
} as const;

export function t(lang: Lang, path: string): string {
  const keys = path.split(".");
  let current: unknown = translations[lang];

  for (const key of keys) {
    if (typeof current === "object" && current !== null && key in current) {
      current = (current as Record<string, unknown>)[key];
    } else {
      console.warn(`Translation missing: ${lang}.${path}`);
      return path;
    }
  }

  return typeof current === "string" ? current : path;
}
