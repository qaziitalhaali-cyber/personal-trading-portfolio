import React from "react";
import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";

export interface ArticlePdfItem {
  id: string;
  docType: string; // e.g. "Trading Strategy" | "Technique & Setup" | "Learning Note" | "Learning Phase"
  title: string;
  content: string;
  meta?: { label: string; value: string }[];
  checklist?: { text: string; completed: boolean }[];
  updatedAt?: string;
}

interface ArticlePdfDocumentProps {
  items: ArticlePdfItem[];
  documentTitle?: string;
  mediaUrlMap?: Record<string, string>;
}

const IMAGE_LINE_REGEX = /^!\[([^\]]*)\]\(([^)]+)\)$/;

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#241c15",
    backgroundColor: "#fdfcf9",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1.5,
    borderBottomColor: "#5c3d24",
    paddingBottom: 8,
    marginBottom: 14,
  },
  docType: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#5c3d24",
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  dateText: {
    fontSize: 8,
    color: "#6e6254",
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#241c15",
    textTransform: "uppercase",
    marginBottom: 8,
    lineHeight: 1.25,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 0.75,
    borderBottomColor: "#ddd3c2",
  },
  metaPill: {
    borderWidth: 0.75,
    borderColor: "#ddd3c2",
    backgroundColor: "#f2ede2",
    borderRadius: 2,
    paddingHorizontal: 6,
    paddingVertical: 3,
    fontSize: 8,
    color: "#241c15",
  },
  metaLabel: {
    color: "#6e6254",
  },
  h2: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#241c15",
    textTransform: "uppercase",
    marginTop: 12,
    marginBottom: 5,
  },
  h3: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#5c3d24",
    marginTop: 9,
    marginBottom: 4,
  },
  paragraph: {
    fontSize: 10,
    lineHeight: 1.55,
    color: "#2c2219",
    marginBottom: 7,
  },
  bold: {
    fontWeight: "bold",
    color: "#241c15",
  },
  italic: {
    fontStyle: "italic",
  },
  link: {
    color: "#15803d",
    textDecoration: "underline",
  },
  bulletRow: {
    flexDirection: "row",
    marginBottom: 4,
    paddingLeft: 6,
  },
  bulletDot: {
    width: 10,
    fontSize: 10,
    color: "#5c3d24",
  },
  bulletText: {
    flex: 1,
    fontSize: 10,
    lineHeight: 1.5,
  },
  figure: {
    marginTop: 8,
    marginBottom: 10,
    alignItems: "center",
  },
  image: {
    width: "100%",
    maxHeight: 280,
    objectFit: "contain",
    borderWidth: 0.75,
    borderColor: "#ddd3c2",
  },
  caption: {
    fontSize: 8,
    color: "#6e6254",
    marginTop: 3,
    textAlign: "center",
  },
  checklistBox: {
    marginTop: 8,
    marginBottom: 10,
    padding: 10,
    borderWidth: 0.75,
    borderColor: "#ddd3c2",
    backgroundColor: "#f7f4ee",
    borderRadius: 2,
  },
  checklistTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#5c3d24",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  checklistRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  checkMark: {
    width: 18,
    fontSize: 9,
    fontWeight: "bold",
    color: "#15803d",
  },
  checkMarkPending: {
    width: 18,
    fontSize: 9,
    color: "#6e6254",
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: "#ddd3c2",
    paddingTop: 6,
    fontSize: 8,
    color: "#6e6254",
  },
});

function renderInlinePdfText(text: string): React.ReactNode[] {
  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <Text key={idx} style={styles.link}>
          {linkMatch[1]}
        </Text>
      );
    }

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <Text key={idx} style={styles.bold}>
          {part.slice(2, -2)}
        </Text>
      );
    }

    if (
      ((part.startsWith("*") && part.endsWith("*")) ||
        (part.startsWith("_") && part.endsWith("_"))) &&
      part.length > 2
    ) {
      return (
        <Text key={idx} style={styles.italic}>
          {part.slice(1, -1)}
        </Text>
      );
    }

    return <Text key={idx}>{part}</Text>;
  });
}

function resolvePdfImageSrc(rawUrl: string, mediaUrlMap?: Record<string, string>): string | null {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("media://")) {
    const id = trimmed.slice("media://".length);
    return mediaUrlMap?.[id] ?? null;
  }
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

function renderContentBlocks(content: string, mediaUrlMap?: Record<string, string>) {
  const lines = (content || "").replace(/\r\n/g, "\n").split("\n");
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    if (line.startsWith("## ")) {
      nodes.push(
        <Text key={key++} style={styles.h2}>
          {line.slice(3).trim()}
        </Text>
      );
      i++;
      continue;
    }

    if (line.startsWith("### ")) {
      nodes.push(
        <Text key={key++} style={styles.h3}>
          {line.slice(4).trim()}
        </Text>
      );
      i++;
      continue;
    }

    const imgMatch = line.match(IMAGE_LINE_REGEX);
    if (imgMatch) {
      const caption = imgMatch[1]?.trim();
      const src = resolvePdfImageSrc(imgMatch[2], mediaUrlMap);
      if (src) {
        nodes.push(
          <View key={key++} style={styles.figure} wrap={false}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            <Image src={src} style={styles.image} />
            {caption ? <Text style={styles.caption}>{caption}</Text> : null}
          </View>
        );
      }
      i++;
      continue;
    }

    if (line.startsWith("- ") || line.startsWith("* ")) {
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (cur.startsWith("- ") || cur.startsWith("* ")) {
          nodes.push(
            <View key={key++} style={styles.bulletRow} wrap={false}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>{renderInlinePdfText(cur.slice(2).trim())}</Text>
            </View>
          );
          i++;
        } else {
          break;
        }
      }
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith("## ") ||
        cur.startsWith("### ") ||
        cur.startsWith("- ") ||
        cur.startsWith("* ") ||
        IMAGE_LINE_REGEX.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i++;
    }

    nodes.push(
      <Text key={key++} style={styles.paragraph}>
        {renderInlinePdfText(paraLines.join(" "))}
      </Text>
    );
  }

  return nodes;
}

export function ArticlePdfDocument({
  items,
  documentTitle = "Trading Playbook Document",
  mediaUrlMap,
}: ArticlePdfDocumentProps) {
  const generated = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <Document title={documentTitle} author="Personal Trading Journey System">
      {items.map((item) => (
        <Page key={item.id} size="A4" style={styles.page}>
          <View style={styles.topBar}>
            <Text style={styles.docType}>{item.docType}</Text>
            <Text style={styles.dateText}>
              {item.updatedAt ? `Updated ${item.updatedAt} • ` : ""}Exported {generated}
            </Text>
          </View>

          <Text style={styles.title}>{item.title}</Text>

          {item.meta && item.meta.length > 0 && (
            <View style={styles.metaRow}>
              {item.meta.map((m, idx) => (
                <Text key={idx} style={styles.metaPill}>
                  <Text style={styles.metaLabel}>{m.label}: </Text>
                  {m.value}
                </Text>
              ))}
            </View>
          )}

          {item.checklist && item.checklist.length > 0 && (
            <View style={styles.checklistBox}>
              <Text style={styles.checklistTitle}>Objectives Checklist</Text>
              {item.checklist.map((obj, idx) => (
                <View key={idx} style={styles.checklistRow} wrap={false}>
                  <Text style={obj.completed ? styles.checkMark : styles.checkMarkPending}>
                    {obj.completed ? "[✓]" : "[ ]"}
                  </Text>
                  <Text style={styles.bulletText}>{obj.text}</Text>
                </View>
              ))}
            </View>
          )}

          {renderContentBlocks(item.content, mediaUrlMap)}

          <View style={styles.footer} fixed>
            <Text>{item.title}</Text>
            <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
          </View>
        </Page>
      ))}
    </Document>
  );
}
