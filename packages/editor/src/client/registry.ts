// Every component the generator can name in a screen file, by file name: the editor draws with the app's own UI kit.
import type { ComponentType } from "react";
import { Accordion } from "../../../screen2app/src/targets/one/runtime/ui/Accordion.tsx";
import { Menu } from "../../../screen2app/src/targets/one/runtime/ui/Menu.tsx";
import { Popover } from "../../../screen2app/src/targets/one/runtime/ui/Popover.tsx";
import { Sheet } from "../../../screen2app/src/targets/one/runtime/ui/Sheet.tsx";
import { Badge } from "../../../screen2app/src/targets/one/runtime/ui/Badge.tsx";
import { BottomNav } from "../../../screen2app/src/targets/one/runtime/ui/BottomNav.tsx";
import { Box } from "../../../screen2app/src/targets/one/runtime/ui/Box.tsx";
import { Button } from "../../../screen2app/src/targets/one/runtime/ui/Button.tsx";
import { Card } from "../../../screen2app/src/targets/one/runtime/ui/Card.tsx";
import { Checkbox } from "../../../screen2app/src/targets/one/runtime/ui/Checkbox.tsx";
import { Chip } from "../../../screen2app/src/targets/one/runtime/ui/Chip.tsx";
import { CircularProgress } from "../../../screen2app/src/targets/one/runtime/ui/CircularProgress.tsx";
import { Dialog } from "../../../screen2app/src/targets/one/runtime/ui/Dialog.tsx";
import { DateField } from "../../../screen2app/src/targets/one/runtime/ui/DateField.tsx";
import { Divider } from "../../../screen2app/src/targets/one/runtime/ui/Divider.tsx";
import { ExtendedFab } from "../../../screen2app/src/targets/one/runtime/ui/ExtendedFab.tsx";
import { Fab } from "../../../screen2app/src/targets/one/runtime/ui/Fab.tsx";
import { IconButton } from "../../../screen2app/src/targets/one/runtime/ui/IconButton.tsx";
import { Image } from "../../../screen2app/src/targets/one/runtime/ui/Image.tsx";
import { LinearProgress } from "../../../screen2app/src/targets/one/runtime/ui/LinearProgress.tsx";
import { ListItem } from "../../../screen2app/src/targets/one/runtime/ui/ListItem.tsx";
import { LoadingIndicator } from "../../../screen2app/src/targets/one/runtime/ui/LoadingIndicator.tsx";
import { NavRail } from "../../../screen2app/src/targets/one/runtime/ui/NavRail.tsx";
import { MapArt } from "../../../screen2app/src/targets/one/runtime/ui/MapArt.tsx";
import { Placeholder } from "../../../screen2app/src/targets/one/runtime/ui/Placeholder.tsx";
import { Radio } from "../../../screen2app/src/targets/one/runtime/ui/Radio.tsx";
import { SearchBar } from "../../../screen2app/src/targets/one/runtime/ui/SearchBar.tsx";
import { Select } from "../../../screen2app/src/targets/one/runtime/ui/Select.tsx";
import { Slider } from "../../../screen2app/src/targets/one/runtime/ui/Slider.tsx";
import { Snackbar } from "../../../screen2app/src/targets/one/runtime/ui/Snackbar.tsx";
import { Switch } from "../../../screen2app/src/targets/one/runtime/ui/Switch.tsx";
import { Tabs } from "../../../screen2app/src/targets/one/runtime/ui/Tabs.tsx";
import { Text } from "../../../screen2app/src/targets/one/runtime/ui/Text.tsx";
import { TextField } from "../../../screen2app/src/targets/one/runtime/ui/TextField.tsx";
import { Toolbar } from "../../../screen2app/src/targets/one/runtime/ui/Toolbar.tsx";
import { TopAppBar } from "../../../screen2app/src/targets/one/runtime/ui/TopAppBar.tsx";
import { Unsupported } from "../../../screen2app/src/targets/one/runtime/ui/Unsupported.tsx";

// ValidField needs a validated-form scope the editor does not run; it is drawn as the TextField it wraps.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const REGISTRY: Record<string, ComponentType<any>> = {
  Accordion, Menu, Popover, Sheet, Badge, BottomNav, Box, Button, Card, Checkbox, Chip, CircularProgress, DateField, Dialog, Divider, ExtendedFab, Fab, IconButton, Image,
  LinearProgress, ListItem, LoadingIndicator, MapArt, NavRail, Placeholder, Radio, SearchBar, Select, Slider, Snackbar, Switch, Tabs, Text,
  TextField, Toolbar, TopAppBar, Unsupported, ValidField: TextField,
};
