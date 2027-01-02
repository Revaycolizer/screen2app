FROM registry.fedoraproject.org/fedora:44
RUN dnf -y -q install weston vte291-gtk4 gtk4 libadwaita webkitgtk6.0 gtksourceview5 libsoup3 mesa-dri-drivers mesa-libEGL mesa-vulkan-drivers libX11 libxkbcommon fontconfig dejavu-sans-fonts dbus-x11 && dnf clean all
