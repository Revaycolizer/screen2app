using System;
using System.Runtime.InteropServices;

// Mouse and window helpers for the Windows workflow: the runner's screen is small and has no one at it.
public class Mouse {
  [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Rt, B; }
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern void mouse_event(int f, int dx, int dy, int d, int e);
  [DllImport("user32.dll")] static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] static extern bool MoveWindow(IntPtr h, int x, int y, int w, int hh, bool r);
  [DllImport("user32.dll")] static extern bool SystemParametersInfo(int a, int p, ref int v, int f);
  [DllImport("user32.dll")] static extern bool SystemParametersInfo(int a, int p, IntPtr v, int f);

  /// whether Windows is set to show animations (SPI_GETCLIENTAREAANIMATION); apps read "off" as prefers-reduced-motion
  public static bool Animations() { int v = 0; SystemParametersInfo(0x1042, 0, ref v, 0); return v != 0; }

  /// switch animations on (SPI_SETCLIENTAREAANIMATION), before the app starts
  public static void AnimationsOn() { SystemParametersInfo(0x1043, 0, (IntPtr)1, 3); }

  /// put the window at the top-left corner with this size, so all of it is on the screen
  public static void Fit(string title, int w, int hh) { MoveWindow(FindWindow(null, title), 0, 0, w, hh, true); }

  /// a left click at a screen position
  public static void ClickAt(int x, int y) {
    SetCursorPos(x, y);
    mouse_event(2, 0, 0, 0, 0);
    mouse_event(4, 0, 0, 0, 0);
  }
}
