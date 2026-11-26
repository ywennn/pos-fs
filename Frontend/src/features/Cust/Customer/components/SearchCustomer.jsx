import { useState } from "react";
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { User } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

function SearchCustomer({ value = "", onChange, onSelectName, names = [] }) {
  const [isOpen, setIsOpen] = useState(false);

  const filteredNames = names.filter((n) =>
    n.toLowerCase().includes(value.trim().toLowerCase())
  );

  const showDropdown = isOpen && value.trim().length > 0 && filteredNames.length > 0;

  const handleInputChange = (val) => {
    onChange(val);
    setIsOpen(true);
  };

  const handleSelectItem = (selectedName) => {
    onChange(selectedName);
    onSelectName?.(selectedName);
    setIsOpen(false); 
  };

  return (
    <div className="w-full relative">
      <Command shouldFilter={false} className="overflow-visible bg-transparent [&_svg]:hidden">
        <CommandInput
          className="text-center p-3 text-base font-medium placeholder:text-[#2B080B]/30"
          placeholder="PRESIDEN PARKO"
          value={value}
          onValueChange={handleInputChange}
          onFocus={() => {
            if (value.trim().length > 0 && filteredNames.length > 0) {
              setIsOpen(true);
            }
          }}
        />

        {/* Animasi Melayang Buka & Tutup */}
        <AnimatePresence>
          {showDropdown && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute top-full left-0 right-0 z-50 mt-1"
            >
              <CommandList className="max-h-25 rounded-xl border border-[#C58A32]/40 bg-[#FAF6EE] shadow-xl p-2 backdrop-blur-md">
                {filteredNames.map((n) => (
                  <CommandItem
                    key={n}
                    value={n}
                    onSelect={() => handleSelectItem(n)}
                    className="cursor-pointer flex items-center justify-between rounded-lg px-3 py-2.5 text-sm hover:bg-[#FCCD7F]/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-[#C58A32]" />
                      <span className="font-medium text-[#2B080B]">{n}</span>
                    </div>
                   
                  </CommandItem>
                ))}
              </CommandList>
            </motion.div>
          )}
        </AnimatePresence>
      </Command>
    </div>
  );
}

export default SearchCustomer;